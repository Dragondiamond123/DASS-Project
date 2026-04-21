const request = require('supertest');
const express = require('express');
const cors = require('cors');
const scavengerRouter = require('../../routes/scavengerGame');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Game');
jest.mock('../../models/Score');

const Game = require('../../models/Game');
const Score = require('../../models/Score');

describe('Scavenger Game Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/scavenger', scavengerRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /:language — All scenes ─────────────────────────────────────────
    describe('GET /api/scavenger/:language', () => {
        test('should return scenes for hindi', async () => {
            const mockScenes = [
                { gameId: 'sc-1', title: 'Kitchen Hunt', level: 1 },
                { gameId: 'sc-2', title: 'Market Hunt', level: 2 }
            ];
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockScenes) })
            });

            const res = await request(app).get('/api/scavenger/hindi');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.scenes).toHaveLength(2);
            expect(Game.find).toHaveBeenCalledWith({ gameType: 'scavenger', language: 'hindi', isActive: true });
        });

        test('should return empty scenes array when none active', async () => {
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) })
            });

            const res = await request(app).get('/api/scavenger/telugu');
            expect(res.status).toBe(200);
            expect(res.body.scenes).toEqual([]);
        });

        test('should return 500 on database error', async () => {
            Game.find = jest.fn().mockReturnValue({
                select: jest.fn().mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB error')) })
            });

            const res = await request(app).get('/api/scavenger/hindi');
            expect(res.status).toBe(500);
            expect(res.body.success).toBe(false);
        });
    });

    // ── GET /:language/:level — Specific scene ────────────────────────────
    describe('GET /api/scavenger/:language/:level', () => {
        test('should return specific scene data', async () => {
            const mockScene = { gameId: 'sc-1', title: 'Kitchen Hunt', level: 1, language: 'hindi', gameData: {} };
            Game.findOne = jest.fn().mockResolvedValue(mockScene);

            const res = await request(app).get('/api/scavenger/hindi/1');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.scene.gameId).toBe('sc-1');
            expect(Game.findOne).toHaveBeenCalledWith({ gameType: 'scavenger', language: 'hindi', level: 1, isActive: true });
        });

        test('should return 404 when scene not found', async () => {
            Game.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/scavenger/hindi/99');
            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Scavenger scene not found');
        });
    });

    // ── POST /score — Submit score ──────────────────────────────────────────
    describe('POST /api/scavenger/score', () => {
        test('should save a valid score entry', async () => {
            const mockGame = { language: 'hindi', level: 1 };
            Game.findOne = jest.fn().mockResolvedValue(mockGame);
            const savedScore = { _id: 'score-1', score: 80 };
            Score.mockImplementation(() => ({ save: jest.fn().mockResolvedValue(savedScore), ...savedScore }));

            const res = await request(app)
                .post('/api/scavenger/score')
                .send({ userId: 'u1', gameId: 'sc-1', score: 80, correctAnswers: 8, totalQuestions: 10, timeTaken: 45 });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
        });

        test('should return 400 when required fields are missing', async () => {
            const res = await request(app)
                .post('/api/scavenger/score')
                .send({ userId: 'u1' }); // missing gameId and score

            expect(res.status).toBe(400);
            expect(res.body.error).toContain('Missing required fields');
        });

        test('should return 404 when gameId does not exist', async () => {
            Game.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app)
                .post('/api/scavenger/score')
                .send({ userId: 'u1', gameId: 'bad-id', score: 50 });

            expect(res.status).toBe(404);
            expect(res.body.error).toBe('Game not found');
        });
    });
});
