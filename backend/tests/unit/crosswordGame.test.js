const request = require('supertest');
const express = require('express');
const cors = require('cors');
const crosswordRouter = require('../../routes/crosswordGame');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Crossword');
jest.mock('../../models/CrosswordProgress');

const Crossword = require('../../models/Crossword');
const CrosswordProgress = require('../../models/CrosswordProgress');

describe('Kids Crossword Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/crossword', crosswordRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /data/:language/:level ──────────────────────────────────────────
    describe('GET /api/crossword/data/:language/:level', () => {
        const mockContent = {
            totalLevels: 5,
            levels: [{ level: 1, slots: [] }],
            wordBank: []
        };

        test('should return crossword puzzle data for Hindi level 1', async () => {
            Crossword.findOne = jest.fn().mockResolvedValue(mockContent);

            const res = await request(app).get('/api/crossword/data/hi/1');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toHaveProperty('grid');
            expect(res.body.data).toHaveProperty('words');
            expect(res.body.data.language).toBe('hi');
            expect(res.body.data.level).toBe(1);
        });

        test('should return crossword puzzle data for Telugu level 2', async () => {
            Crossword.findOne = jest.fn().mockResolvedValue({
                ...mockContent,
                levels: [{ level: 2, slots: [] }]
            });

            const res = await request(app).get('/api/crossword/data/te/2');
            expect(res.status).toBe(200);
            expect(res.body.data.language).toBe('te');
        });

        test('should return 400 for invalid language code', async () => {
            const res = await request(app).get('/api/crossword/data/fr/1');
            expect(res.status).toBe(400);
            expect(res.body.error).toContain('Language must be');
        });

        test('should return 404 when no crossword content is in the database', async () => {
            Crossword.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/crossword/data/hi/1');
            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Crossword content is not available.');
        });

        test('should return 404 when the specific level template does not exist', async () => {
            Crossword.findOne = jest.fn().mockResolvedValue({
                totalLevels: 3,
                levels: [],   // no matching level
                wordBank: []
            });

            const res = await request(app).get('/api/crossword/data/hi/1');
            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Level template not found.');
        });

        test('should return 500 on database failure', async () => {
            Crossword.findOne = jest.fn().mockRejectedValue(new Error('DB error'));

            const res = await request(app).get('/api/crossword/data/hi/1');
            expect(res.status).toBe(500);
        });
    });

    // ── POST /save-progress ─────────────────────────────────────────────────
    describe('POST /api/crossword/save-progress', () => {
        test('should create a new progress record for first-time player', async () => {
            CrosswordProgress.findOne = jest.fn().mockResolvedValue(null);
            const savedProgress = { userId: 'u1', level: 1, score: 50, completed: false };
            CrosswordProgress.mockImplementation(() => ({ save: jest.fn().mockResolvedValue(savedProgress), ...savedProgress }));

            const res = await request(app)
                .post('/api/crossword/save-progress')
                .send({ userId: 'u1', score: 50, completed: false, language: 'hi', level: 1 });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        test('should update an existing progress record with higher score', async () => {
            const mockProgress = {
                userId: 'u1', score: 30, attempts: 1, completed: false, completedWords: [], lastPlayed: null,
                save: jest.fn().mockResolvedValue(true)
            };
            CrosswordProgress.findOne = jest.fn().mockResolvedValue(mockProgress);

            const res = await request(app)
                .post('/api/crossword/save-progress')
                .send({ userId: 'u1', score: 80, completed: true, language: 'hi', level: 1 });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(mockProgress.score).toBe(80); // higher score wins
            expect(mockProgress.attempts).toBe(2);
        });

        test('should return 400 when required fields are missing', async () => {
            const res = await request(app)
                .post('/api/crossword/save-progress')
                .send({ userId: 'u1' }); // missing score and completed

            expect(res.status).toBe(400);
            expect(res.body.error).toContain('required');
        });
    });

    // ── GET /progress/:userId/all ───────────────────────────────────────────
    describe('GET /api/crossword/progress/:userId/all', () => {
        test('should return default 5-level progress for a new user', async () => {
            CrosswordProgress.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

            const res = await request(app).get('/api/crossword/progress/u1/all');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toHaveLength(5);
            expect(res.body.data[0].score).toBe(0);
            expect(res.body.data[0].completed).toBe(false);
        });

        test('should return existing progress for a returning player', async () => {
            const mockProgress = [{ level: 1, score: 40, completed: true }];
            CrosswordProgress.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockProgress) });

            const res = await request(app).get('/api/crossword/progress/u1/all');

            expect(res.status).toBe(200);
            expect(res.body.data).toHaveLength(1);
        });
    });

    // ── GET /progress/:userId ───────────────────────────────────────────────
    describe('GET /api/crossword/progress/:userId', () => {
        test('should return progress for a specific level', async () => {
            const mockProgress = { userId: 'u1', level: 2, score: 60, completed: false };
            CrosswordProgress.findOne = jest.fn().mockResolvedValue(mockProgress);

            const res = await request(app).get('/api/crossword/progress/u1?level=2');

            expect(res.status).toBe(200);
            expect(res.body.data.score).toBe(60);
        });

        test('should return default zero progress for new user at a level', async () => {
            CrosswordProgress.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/crossword/progress/u1?level=3');

            expect(res.status).toBe(200);
            expect(res.body.data.score).toBe(0);
            expect(res.body.data.completed).toBe(false);
        });
    });
});
