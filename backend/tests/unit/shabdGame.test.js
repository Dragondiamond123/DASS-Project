const request = require('supertest');
const express = require('express');
const cors = require('cors');
const shabdRouter = require('../../routes/shabdGame');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Game');
const Game = require('../../models/Game');

describe('Shabd Game Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/shabd', shabdRouter);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── GET /:language — All levels ─────────────────────────────────────────
    describe('GET /api/shabd/:language', () => {
        test('should return all levels for hindi', async () => {
            const mockGames = [
                { gameId: 'shabd-1', level: 1, title: 'Easy Match', difficulty: 'easy' },
                { gameId: 'shabd-2', level: 2, title: 'Medium Match', difficulty: 'medium' }
            ];
            Game.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockGames) });

            const res = await request(app).get('/api/shabd/hindi');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.levels).toHaveLength(2);
            expect(res.body.levels[0].level).toBe(1);
            expect(Game.find).toHaveBeenCalledWith({ gameType: 'shabd', language: 'hindi' });
        });

        test('should return 404 when no games found for language', async () => {
            Game.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

            const res = await request(app).get('/api/shabd/telugu');

            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toBe('No shabd games found');
        });

        test('should return 500 on database error', async () => {
            Game.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockRejectedValue(new Error('DB failure'))
            });

            const res = await request(app).get('/api/shabd/hindi');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /:language/:level — Specific level ────────────────────────────
    describe('GET /api/shabd/:language/:level', () => {
        test('should return game data for a specific level', async () => {
            const mockGame = {
                gameId: 'shabd-1',
                level: 1,
                language: 'hindi',
                gameData: [{ word: 'सेब', image: '/seb.png' }]
            };
            Game.findOne = jest.fn().mockResolvedValue(mockGame);

            const res = await request(app).get('/api/shabd/hindi/1');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(Array.isArray(res.body.gameData)).toBe(true);
            expect(Game.findOne).toHaveBeenCalledWith({ gameType: 'shabd', language: 'hindi', level: 1 });
        });

        test('should return 404 when level not found', async () => {
            Game.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/shabd/hindi/99');

            expect(res.status).toBe(404);
            expect(res.body.message).toBe('Shabd game level not found');
        });
    });
});
