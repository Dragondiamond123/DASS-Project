const request = require('supertest');
const express = require('express');
const cors = require('cors');
const wordJumbleRouter = require('../../routes/wordJumble');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Game');
const Game = require('../../models/Game');

describe('Word Jumble Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/word-jumble', wordJumbleRouter);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── GET /levels ─────────────────────────────────────────────────────────
    describe('GET /api/word-jumble/levels', () => {
        test('should return levels for hindi by default', async () => {
            const mockGames = [
                { level: 1, title: 'Easy Jumble', difficulty: 'easy' },
                { level: 2, title: 'Medium Jumble', difficulty: 'medium' }
            ];
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockGames) })
            });

            const res = await request(app).get('/api/word-jumble/levels');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
            expect(res.body[0].level).toBe(1);
            expect(Game.find).toHaveBeenCalledWith({ gameType: 'scrambled-sentences', language: 'hindi' });
        });

        test('should respect the language query param', async () => {
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) })
            });

            await request(app).get('/api/word-jumble/levels?language=telugu');

            expect(Game.find).toHaveBeenCalledWith({ gameType: 'scrambled-sentences', language: 'telugu' });
        });

        test('should return empty array when no levels exist', async () => {
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) })
            });

            const res = await request(app).get('/api/word-jumble/levels');
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });
    });

    // ── GET /play ────────────────────────────────────────────────────────────
    describe('GET /api/word-jumble/play', () => {
        test('should return 5 random sentences for a valid game', async () => {
            const sentences = Array.from({ length: 8 }, (_, i) => ({
                sentence: `sentence ${i}`,
                words: [`word${i}`, 'goes', 'here']
            }));
            const mockGame = {
                _id: 'g1',
                title: 'Word Jumble L1',
                language: 'hindi',
                level: 1,
                difficulty: 'easy',
                gameData: sentences
            };
            Game.findOne = jest.fn().mockResolvedValue(mockGame);

            const res = await request(app).get('/api/word-jumble/play?language=hindi&level=1');

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('sentences');
            // Should pick at most 5
            expect(res.body.sentences.length).toBeLessThanOrEqual(5);
        });

        test('should return 404 when no game found for language and level', async () => {
            Game.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/word-jumble/play?language=hindi&level=99');

            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Game not found for this language and level');
        });

        test('should return 500 on database error', async () => {
            Game.findOne = jest.fn().mockRejectedValue(new Error('DB timeout'));

            const res = await request(app).get('/api/word-jumble/play');

            expect(res.status).toBe(500);
        });
    });
});
