const request = require('supertest');
const express = require('express');
const cors = require('cors');
const consonantRouter = require('../../routes/consonantQuiz');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Consonant');
jest.mock('../../models/Score');

const Consonant = require('../../models/Consonant');
const Score = require('../../models/Score');

describe('Consonant Quiz / Bubble Shooter Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/consonant', consonantRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /question ───────────────────────────────────────────────────────
    describe('GET /api/consonant/question', () => {
        const make4Consonants = () => [
            { _id: 'c1', letter: 'क', audioBase64: 'base64_ka', language: 'hindi' },
            { _id: 'c2', letter: 'ख', audioBase64: 'base64_kha', language: 'hindi' },
            { _id: 'c3', letter: 'ग', audioBase64: 'base64_ga', language: 'hindi' },
            { _id: 'c4', letter: 'घ', audioBase64: 'base64_gha', language: 'hindi' }
        ];

        test('should return a question with 4 options', async () => {
            Consonant.aggregate = jest.fn().mockResolvedValue(make4Consonants());

            const res = await request(app).get('/api/consonant/question?language=hindi');

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('questionId');
            expect(res.body).toHaveProperty('correctLetter');
            expect(res.body.options).toHaveLength(4);
        });

        test('should default to hindi when no language query provided', async () => {
            Consonant.aggregate = jest.fn().mockResolvedValue(make4Consonants());

            await request(app).get('/api/consonant/question');

            expect(Consonant.aggregate).toHaveBeenCalledWith([
                { $match: { language: 'hindi' } },
                { $sample: { size: 4 } }
            ]);
        });

        test('should return 400 when fewer than 4 consonants are available', async () => {
            Consonant.aggregate = jest.fn().mockResolvedValue([
                { _id: 'c1', letter: 'क', language: 'hindi' }
            ]);

            const res = await request(app).get('/api/consonant/question?language=hindi');
            expect(res.status).toBe(400);
            expect(res.body.error).toBe('Not enough consonants for this language');
        });

        test('should return 500 on aggregate failure', async () => {
            Consonant.aggregate = jest.fn().mockRejectedValue(new Error('DB error'));

            const res = await request(app).get('/api/consonant/question');
            expect(res.status).toBe(500);
        });
    });

    // ── POST /submit — Check answer ─────────────────────────────────────────
    describe('POST /api/consonant/submit', () => {
        test('should return isCorrect=true when questionId matches selectedOptionId', async () => {
            Score.findOne = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue({ score: 30 }) });
            Score.create = jest.fn().mockResolvedValue({});

            const res = await request(app)
                .post('/api/consonant/submit')
                .send({ userId: 'u1', language: 'hindi', questionId: 'c2', selectedOptionId: 'c2' });

            expect(res.status).toBe(200);
            expect(res.body.isCorrect).toBe(true);
            expect(res.body.currentScore).toBe(40); // 30 + 10
        });

        test('should return isCorrect=false when answer is wrong', async () => {
            Score.findOne = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue({ score: 20 }) });

            const res = await request(app)
                .post('/api/consonant/submit')
                .send({ userId: 'u1', language: 'hindi', questionId: 'c1', selectedOptionId: 'c3' });

            expect(res.status).toBe(200);
            expect(res.body.isCorrect).toBe(false);
            expect(res.body.currentScore).toBe(20); // unchanged
            expect(Score.create).not.toHaveBeenCalled();
        });

        test('should return 400 when required fields are missing', async () => {
            const res = await request(app)
                .post('/api/consonant/submit')
                .send({ userId: 'u1' }); // missing language, questionId, selectedOptionId

            expect(res.status).toBe(400);
            expect(res.body.error).toBe('Missing required fields');
        });

        test('should start score from 0 when user has no prior score', async () => {
            Score.findOne = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(null) });
            Score.create = jest.fn().mockResolvedValue({});

            const res = await request(app)
                .post('/api/consonant/submit')
                .send({ userId: 'newUser', language: 'hindi', questionId: 'c1', selectedOptionId: 'c1' });

            expect(res.body.currentScore).toBe(10); // 0 + 10
        });
    });

    // ── GET /score — Get latest score ───────────────────────────────────────
    describe('GET /api/consonant/score', () => {
        test('should return the latest score for a user', async () => {
            Score.findOne = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue({ score: 70 }) });

            const res = await request(app).get('/api/consonant/score?userId=u1&language=hindi');
            expect(res.status).toBe(200);
            expect(res.body.score).toBe(70);
        });

        test('should return 0 when user has no score yet', async () => {
            Score.findOne = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(null) });

            const res = await request(app).get('/api/consonant/score?userId=newUser&language=hindi');
            expect(res.status).toBe(200);
            expect(res.body.score).toBe(0);
        });

        test('should return 400 when userId or language is missing', async () => {
            const res = await request(app).get('/api/consonant/score?userId=u1');
            expect(res.status).toBe(400);
        });
    });
});
