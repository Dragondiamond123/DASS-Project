const request = require('supertest');
const express = require('express');
const cors = require('cors');
const wordSortingRouter = require('../../routes/wordSortingBasket');

jest.mock('../../config/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../models/WordSortingItem');
const WordSortingItem = require('../../models/WordSortingItem');

describe('Word Sorting Basket Routes - Unit Tests', () => {
    let app;

    beforeAll(() => {
        app = express();
        app.use(cors());
        app.use(express.json());
        app.use('/api/word-sorting-basket', wordSortingRouter);
    });

    beforeEach(() => jest.clearAllMocks());

    // ── GET /words ──────────────────────────────────────────────────────────
    describe('GET /api/word-sorting-basket/words', () => {
        test('should return all words when no filter is given', async () => {
            const mockWords = [
                { word: 'सेब', category: 'fruits', language: 'hindi' },
                { word: 'कुत्ता', category: 'animals', language: 'hindi' }
            ];
            WordSortingItem.find = jest.fn().mockReturnValue({ sort: jest.fn().mockResolvedValue(mockWords) });

            const res = await request(app).get('/api/word-sorting-basket/words');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
            expect(WordSortingItem.find).toHaveBeenCalledWith({});
        });

        test('should filter words by language', async () => {
            WordSortingItem.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockResolvedValue([{ word: 'సేపు', category: 'fruits', language: 'telugu' }])
            });

            const res = await request(app).get('/api/word-sorting-basket/words?language=telugu');

            expect(res.status).toBe(200);
            expect(WordSortingItem.find).toHaveBeenCalledWith({ language: 'telugu' });
        });

        test('should filter words by both language and category', async () => {
            WordSortingItem.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockResolvedValue([{ word: 'सेब', category: 'fruits', language: 'hindi' }])
            });

            const res = await request(app).get('/api/word-sorting-basket/words?language=hindi&category=fruits');

            expect(WordSortingItem.find).toHaveBeenCalledWith({ language: 'hindi', category: 'fruits' });
            expect(res.body[0].category).toBe('fruits');
        });

        test('should return 500 on database failure', async () => {
            WordSortingItem.find = jest.fn().mockReturnValue({
                sort: jest.fn().mockRejectedValue(new Error('DB error'))
            });

            const res = await request(app).get('/api/word-sorting-basket/words');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /categories ─────────────────────────────────────────────────────
    describe('GET /api/word-sorting-basket/categories', () => {
        test('should return distinct categories sorted alphabetically', async () => {
            WordSortingItem.distinct = jest.fn().mockResolvedValue(['animals', 'fruits', 'colors']);

            const res = await request(app).get('/api/word-sorting-basket/categories');

            expect(res.status).toBe(200);
            expect(res.body).toEqual(['animals', 'colors', 'fruits']); // sorted
        });

        test('should filter categories by language', async () => {
            WordSortingItem.distinct = jest.fn().mockResolvedValue(['animals', 'fruits']);

            await request(app).get('/api/word-sorting-basket/categories?language=hindi');

            expect(WordSortingItem.distinct).toHaveBeenCalledWith('category', { language: 'hindi' });
        });

        test('should return 500 on database failure', async () => {
            WordSortingItem.distinct = jest.fn().mockRejectedValue(new Error('DB error'));

            const res = await request(app).get('/api/word-sorting-basket/categories');
            expect(res.status).toBe(500);
        });
    });

    // ── GET /summary ────────────────────────────────────────────────────────
    describe('GET /api/word-sorting-basket/summary', () => {
        test('should return word counts for hindi and telugu', async () => {
            WordSortingItem.countDocuments = jest.fn()
                .mockResolvedValueOnce(50)  // hindi count
                .mockResolvedValueOnce(30); // telugu count
            WordSortingItem.aggregate = jest.fn().mockResolvedValue([]);

            const res = await request(app).get('/api/word-sorting-basket/summary');

            expect(res.status).toBe(200);
            expect(res.body.counts.hindi).toBe(50);
            expect(res.body.counts.telugu).toBe(30);
        });

        test('should return 500 on database failure', async () => {
            WordSortingItem.countDocuments = jest.fn().mockRejectedValue(new Error('DB error'));

            const res = await request(app).get('/api/word-sorting-basket/summary');
            expect(res.status).toBe(500);
        });
    });
});
