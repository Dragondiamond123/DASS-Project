const request = require('supertest');
const express = require('express');
const cors = require('cors');
const matraRouter = require('../../routes/matraGame');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/HindiMatra');
jest.mock('../../models/HindiLetter');
jest.mock('../../models/HindiWord');
jest.mock('../../models/Score');

const HindiMatra = require('../../models/HindiMatra');
const HindiLetter = require('../../models/HindiLetter');
const HindiWord = require('../../models/HindiWord');
const Score = require('../../models/Score');

describe('Matra Magic Builder (Swara Pair / Letter Tracing) Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/matra-game', matraRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /levels ─────────────────────────────────────────────────────────
    describe('GET /api/matra-game/levels', () => {
        test('should return exactly 5 game levels', async () => {
            const res = await request(app).get('/api/matra-game/levels');
            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(5);
        });

        test('each level should have mode, matras, and pointsPerCorrect', async () => {
            const res = await request(app).get('/api/matra-game/levels');
            const level = res.body[0];
            expect(level).toHaveProperty('mode');
            expect(level).toHaveProperty('matras');
            expect(level).toHaveProperty('pointsPerCorrect');
            expect(level).toHaveProperty('starsThreshold');
        });

        test('level 5 should be a timed speed challenge', async () => {
            const res = await request(app).get('/api/matra-game/levels');
            expect(res.body[4].mode).toBe('speed');
            expect(res.body[4].timeLimit).toBeGreaterThan(0);
        });
    });

    // ── GET /matras ─────────────────────────────────────────────────────────
    describe('GET /api/matra-game/matras', () => {
        test('should return all Hindi matras sorted by stage', async () => {
            const mockMatras = [
                { symbol: 'ा', stage: 1, levelIntroduced: 1 },
                { symbol: 'ि', stage: 1, levelIntroduced: 1 }
            ];
            HindiMatra.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockMatras) });

            const res = await request(app).get('/api/matra-game/matras');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
            expect(HindiMatra.find).toHaveBeenCalledWith();
        });

        test('should return 500 on database failure', async () => {
            HindiMatra.find = jest.fn().mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB error')) });

            const res = await request(app).get('/api/matra-game/matras');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /consonants ─────────────────────────────────────────────────────
    describe('GET /api/matra-game/consonants', () => {
        test('should return all Hindi consonants sorted by stage', async () => {
            const mockLetters = [{ letter: 'क', stage: 1 }, { letter: 'ख', stage: 1 }];
            HindiLetter.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockLetters) });

            const res = await request(app).get('/api/matra-game/consonants');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
        });

        test('should return 500 on database failure', async () => {
            HindiLetter.find = jest.fn().mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB error')) });

            const res = await request(app).get('/api/matra-game/consonants');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /words ──────────────────────────────────────────────────────────
    describe('GET /api/matra-game/words', () => {
        test('should return words filtered by category', async () => {
            const mockWords = [{ combined: 'कुत्ता', category: 'animals' }];
            HindiWord.find = jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue(mockWords) }) });

            const res = await request(app).get('/api/matra-game/words?category=animals');

            expect(res.status).toBe(200);
            expect(HindiWord.find).toHaveBeenCalledWith({ category: 'animals' });
        });

        test('should limit word count using the limit param', async () => {
            HindiWord.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue([]) })
            });

            await request(app).get('/api/matra-game/words?limit=5');

            const limitMock = HindiWord.find.mock.results[0].value.sort.mock.results[0].value.limit;
            expect(limitMock).toHaveBeenCalledWith(5);
        });

        test('should return 500 on database failure', async () => {
            HindiWord.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnValue({ limit: jest.fn().mockRejectedValue(new Error('error')) })
            });

            const res = await request(app).get('/api/matra-game/words');
            expect(res.status).toBe(500);
        });
    });

    // ── POST /save-score ────────────────────────────────────────────────────
    describe('POST /api/matra-game/save-score', () => {
        test('should save score for a completed level', async () => {
            Score.create = jest.fn().mockResolvedValue({ _id: 's1', score: 90 });

            const res = await request(app)
                .post('/api/matra-game/save-score')
                .send({ userId: 'u1', level: 2, score: 90, correctAnswers: 9, totalQuestions: 10, language: 'hindi' });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(Score.create).toHaveBeenCalledWith(expect.objectContaining({ gameType: 'matra', level: 2, score: 90 }));
        });

        test('should return 400 when userId/level/score are missing', async () => {
            const res = await request(app)
                .post('/api/matra-game/save-score')
                .send({ userId: 'u1' }); // missing level and score

            expect(res.status).toBe(400);
            expect(res.body.error).toContain('required');
        });
    });

    // ── GET /user-progress/:userId ──────────────────────────────────────────
    describe('GET /api/matra-game/user-progress/:userId', () => {
        test('should return highest level and total score for a player', async () => {
            const mockScores = [
                { level: 1, score: 80 },
                { level: 2, score: 120 }
            ];
            Score.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockScores) });

            const res = await request(app).get('/api/matra-game/user-progress/u1');

            expect(res.status).toBe(200);
            expect(res.body.highestLevel).toBe(2);
            expect(res.body.totalScore).toBe(200);
        });

        test('should return zeroed progress for a player with no history', async () => {
            Score.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

            const res = await request(app).get('/api/matra-game/user-progress/newUser');

            expect(res.status).toBe(200);
            expect(res.body.highestLevel).toBe(0);
            expect(res.body.totalScore).toBe(0);
        });
    });
});
