const request = require('supertest');
const express = require('express');
const cors = require('cors');
const fillStoryRouter = require('../../routes/fillStory');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Game');
const Game = require('../../models/Game');

describe('Fill the Story Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/fill-story', fillStoryRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /:language — All levels ─────────────────────────────────────────
    describe('GET /api/fill-story/:language', () => {
        test('should return all fill-story levels for hindi', async () => {
            const mockGames = [
                { gameId: 'fs-1', level: 1, title: 'The Hungry Lion', description: 'A story about a lion', difficulty: 'easy' },
                { gameId: 'fs-2', level: 2, title: 'The Magic Pot', description: 'A magic pot story', difficulty: 'medium' }
            ];
            Game.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockGames) });

            const res = await request(app).get('/api/fill-story/hindi');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.levels).toHaveLength(2);
            expect(res.body.levels[0].id).toBe('fs-1');
            expect(Game.find).toHaveBeenCalledWith({ gameType: 'fill-story', language: 'hindi' });
        });

        test('should return 404 when no fill-story games exist for language', async () => {
            Game.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

            const res = await request(app).get('/api/fill-story/telugu');
            expect(res.status).toBe(404);
            expect(res.body.message).toBe('No fill-story games found');
        });

        test('should return 500 on server error', async () => {
            Game.find = jest.fn().mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB error')) });

            const res = await request(app).get('/api/fill-story/hindi');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /:language/:level — Specific story level ─────────────────────────
    describe('GET /api/fill-story/:language/:level', () => {
        test('should return specific story level data', async () => {
            const mockGame = {
                title: 'The Hungry Lion',
                description: 'A story about a lion',
                gameData: [{ sentence: 'The lion ___ hungry', blank: 'was', options: ['was', 'is', 'am'] }]
            };
            Game.findOne = jest.fn().mockResolvedValue(mockGame);

            const res = await request(app).get('/api/fill-story/hindi/1');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.title).toBe('The Hungry Lion');
            expect(Array.isArray(res.body.gameData)).toBe(true);
            expect(Game.findOne).toHaveBeenCalledWith({ gameType: 'fill-story', language: 'hindi', level: 1 });
        });

        test('should return 404 when specific level not found', async () => {
            Game.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/fill-story/hindi/99');
            expect(res.status).toBe(404);
            expect(res.body.message).toBe('Fill-story level not found');
        });

        test('should return 500 on database error', async () => {
            Game.findOne = jest.fn().mockRejectedValue(new Error('Connection reset'));

            const res = await request(app).get('/api/fill-story/hindi/1');
            expect(res.status).toBe(500);
        });
    });
});
