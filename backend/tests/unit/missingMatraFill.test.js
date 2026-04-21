const request = require('supertest');
const express = require('express');
const cors = require('cors');
const missingMatraRouter = require('../../routes/missingMatraFill');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/HindiMatra');
jest.mock('../../models/HindiLetter');
jest.mock('../../models/HindiWord');
jest.mock('../../models/Score');

const HindiWord = require('../../models/HindiWord');

// Helper to build a mock mongoose chain: .find().sort().limit()
const mockChain = (resolvedValue) => ({
    sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue(resolvedValue)
    })
});

describe('Missing Matra Fill - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/missing-matra', missingMatraRouter);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // ── Levels ────────────────────────────────────────────────────────────────
    describe('GET /api/missing-matra/levels', () => {
        test('should return exactly 3 levels', async () => {
            const res = await request(app).get('/api/missing-matra/levels');
            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(3);
        });

        test('each level should have required config fields', async () => {
            const res = await request(app).get('/api/missing-matra/levels');
            const level = res.body[0];
            expect(level).toHaveProperty('level', 1);
            expect(level).toHaveProperty('matras');
            expect(level).toHaveProperty('wordsPerRound');
            expect(level).toHaveProperty('optionCount');
            expect(level).toHaveProperty('pointsPerCorrect');
            expect(level).toHaveProperty('starsThreshold');
        });

        test('level 3 should have a non-zero timelimit (speed round)', async () => {
            const res = await request(app).get('/api/missing-matra/levels');
            expect(res.body[2].timeLimit).toBeGreaterThan(0);
        });
    });

    // ── Words ─────────────────────────────────────────────────────────────────
    describe('GET /api/missing-matra/words', () => {
        test('should return matched words for given matra filter', async () => {
            const mockWords = [
                { combined: 'कुत्ता', meaning: 'dog', keyMatra: 'u' },
                { combined: 'बिल्ली', meaning: 'cat', keyMatra: 'i' }
            ];
            HindiWord.find = jest.fn().mockReturnValue(mockChain(mockWords));

            const res = await request(app).get('/api/missing-matra/words?matras=u,i&limit=5');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
            expect(res.body[0].combined).toBe('कुत्ता');
            expect(HindiWord.find).toHaveBeenCalledWith(
                expect.objectContaining({ keyMatra: { $in: ['u', 'i'] } })
            );
        });

        test('should apply default filter when no matras query given', async () => {
            HindiWord.find = jest.fn().mockReturnValue(mockChain([]));

            const res = await request(app).get('/api/missing-matra/words');

            expect(res.status).toBe(200);
            // Default filter: keyMatra $exists, no matras param so no $in filter
            expect(HindiWord.find).toHaveBeenCalledWith(
                expect.objectContaining({
                    keyMatra: { $exists: true, $ne: null }
                })
            );
        });

        test('should respect the limit query param', async () => {
            HindiWord.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnValue({
                    limit: jest.fn().mockResolvedValue([])
                })
            });

            await request(app).get('/api/missing-matra/words?limit=7');
            // Verify the chain was called with limit of 7
            const sortMock = HindiWord.find.mock.results[0].value.sort;
            const limitMock = sortMock.mock.results[0].value.limit;
            expect(limitMock).toHaveBeenCalledWith(7);
        });

        test('should return 500 on database failure', async () => {
            HindiWord.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockReturnValue({
                    limit: jest.fn().mockRejectedValue(new Error('DB timeout'))
                })
            });

            const res = await request(app).get('/api/missing-matra/words');
            expect(res.status).toBe(500);
        });

        test('should return empty array when no words match', async () => {
            HindiWord.find = jest.fn().mockReturnValue(mockChain([]));
            const res = await request(app).get('/api/missing-matra/words?matras=aa');
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });
    });
});
