const request = require('supertest');
const express = require('express');
const cors = require('cors');
const quizzesRouter = require('../../routes/quizzes');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/Quiz');
const Quiz = require('../../models/Quiz');

describe('Story Time Quiz Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/quizzes', quizzesRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /:language — All quizzes ────────────────────────────────────────
    describe('GET /api/quizzes/:language', () => {
        test('should return all quizzes for hindi sorted by level', async () => {
            const mockQuizzes = [
                { language: 'hindi', level: 1, questions: [] },
                { language: 'hindi', level: 2, questions: [] }
            ];
            Quiz.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockQuizzes) });

            const res = await request(app).get('/api/quizzes/hindi');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.quizzes).toHaveLength(2);
            expect(Quiz.find).toHaveBeenCalledWith({ language: 'hindi' });
        });

        test('should return empty quizzes array when none exist', async () => {
            Quiz.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

            const res = await request(app).get('/api/quizzes/telugu');
            expect(res.status).toBe(200);
            expect(res.body.quizzes).toHaveLength(0);
        });

        test('should return 400 on database error', async () => {
            Quiz.find = jest.fn().mockReturnValue({ sort: jest.fn().mockRejectedValue(new Error('DB error')) });

            const res = await request(app).get('/api/quizzes/hindi');
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });

    // ── GET /:language/:level — Specific quiz ────────────────────────────────
    describe('GET /api/quizzes/:language/:level', () => {
        test('should return specific quiz by language and level', async () => {
            const mockQuiz = {
                language: 'hindi',
                level: 1,
                questions: [
                    { questionText: 'What did the crow do?', options: ['Flew away', 'Dropped stones', 'Sang a song'], correctAnswer: 1 }
                ]
            };
            Quiz.findOne = jest.fn().mockResolvedValue(mockQuiz);

            const res = await request(app).get('/api/quizzes/hindi/1');

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.quiz).toBeDefined();
            expect(res.body.quiz.questions).toHaveLength(1);
            expect(Quiz.findOne).toHaveBeenCalledWith({ language: 'hindi', level: 1 });
        });

        test('should return 404 when quiz not found for the given level', async () => {
            Quiz.findOne = jest.fn().mockResolvedValue(null);

            const res = await request(app).get('/api/quizzes/hindi/99');
            expect(res.status).toBe(404);
            expect(res.body.message).toBe('Quiz not found');
        });

        test('should return 400 on database error', async () => {
            Quiz.findOne = jest.fn().mockRejectedValue(new Error('DB connection lost'));

            const res = await request(app).get('/api/quizzes/hindi/1');
            expect(res.status).toBe(400);
        });
    });

    // ── POST / — Seed a new quiz ────────────────────────────────────────────
    describe('POST /api/quizzes', () => {
        test('should create and return a new quiz', async () => {
            const quizData = { language: 'hindi', level: 3, questions: [] };
            const savedQuiz = { ...quizData, _id: 'quiz-id-1' };
            Quiz.mockImplementation(() => ({
                save: jest.fn().mockResolvedValue(savedQuiz),
                ...savedQuiz
            }));

            const res = await request(app)
                .post('/api/quizzes')
                .send(quizData);

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
        });

        test('should return 400 when quiz data is invalid', async () => {
            Quiz.mockImplementation(() => ({
                save: jest.fn().mockRejectedValue(new Error('Validation failed'))
            }));

            const res = await request(app)
                .post('/api/quizzes')
                .send({ language: 'hindi' }); // missing required fields

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });
});
