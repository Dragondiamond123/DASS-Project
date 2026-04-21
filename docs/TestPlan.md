# Test Plan — Planetary Literacy Game

---

## Unit Tests

| Test # | Use Case | Pre-conditions | Steps | Expected Result |
|--------|----------|----------------|-------|----------------|
| UT-01 | Missing Matra Fill – Level Configuration | App is running and the Missing Matra game is accessible | 1. Open the Missing Matra game. 2. Observe the level selection screen. | Exactly 3 difficulty levels are listed for the player to choose from. |
| UT-02 | Missing Matra Fill – Level Has All Required Info | Same as UT-01 | 1. Open the Missing Matra game. 2. Select Level 1 and observe its configuration. | Level 1 shows: the matra list, number of words per round, number of answer options, points per correct answer, and star thresholds. |
| UT-03 | Missing Matra Fill – Level 3 Has a Timer | App is running | 1. Open the Missing Matra game. 2. Start Level 3 and observe the screen. | A visible countdown timer is shown on Level 3, making it a speed round. |
| UT-04 | Missing Matra Fill – Words Match the Selected Matra | Database is seeded with Hindi words | 1. Open Missing Matra at Level 1. 2. Observe the words shown on screen. | All words displayed contain the matras for that level (e.g. 'u', 'i'). No unrelated words appear. |
| UT-05 | Missing Matra Fill – Default Words Load Without Filter | Database is seeded | 1. Open Missing Matra without selecting a specific matra filter. 2. Observe words loaded. | Basic level-appropriate words appear automatically from the database. |
| UT-06 | Missing Matra Fill – Word Limit Respected | Database has many words | 1. Open Missing Matra Level 1. 2. Count the number of words shown in the round. | The number of words shown equals the configured words-per-round limit (e.g. 8 words). |
| UT-07 | Missing Matra Fill – No Words Shown When Database Is Empty | Database is empty or no matching words exist | 1. Open Missing Matra. 2. Observe the screen. | Game shows an empty state or a friendly message; no words appear. |
| UT-08 | Missing Matra Fill – Error Message on Failure | Database connection is unavailable | 1. Open Missing Matra. 2. Wait for words to load. | An error message is shown to the user; app does not crash. |
| UT-09 | Shabd Match – All Levels Are Listed | Database is seeded with Shabd levels | 1. Open the Shabd Match game from the Jupiter planet. 2. Observe the level selection screen. | All available Hindi levels appear in order (Level 1, 2, 3…). |
| UT-10 | Shabd Match – No Levels Available Message | No Telugu Shabd levels are seeded | 1. Switch language to Telugu. 2. Open Shabd Match and observe. | A friendly "no levels found" message is shown. |
| UT-11 | Shabd Match – Error on Database Failure | Database is unavailable | 1. Open Shabd Match. 2. Wait for levels to load. | An error state is shown; app does not crash. |
| UT-12 | Shabd Match – Specific Level Loads | Level 1 Shabd data is seeded | 1. Open Shabd Match. 2. Select Level 1. | The game board loads with Hindi words and matching images for Level 1. |
| UT-13 | Shabd Match – Non-existent Level Handled | No Level 99 data exists | 1. Try to access a level that was never created. | A "level not found" message is shown gracefully. |
| UT-14 | Word Jumble – Levels Listed for Hindi | Database has Word Jumble levels | 1. Open Word Jumble from the Saturn planet. 2. Observe the level selection screen. | All Hindi Word Jumble levels appear sorted by difficulty. |
| UT-15 | Word Jumble – Telugu Levels Can Be Loaded | Telugu Word Jumble levels are seeded | 1. Switch the app language to Telugu. 2. Open Word Jumble and observe levels. | Telugu levels are shown correctly. |
| UT-16 | Word Jumble – Empty State When No Levels | No levels seeded for the selected language | 1. Open Word Jumble in a language with no data. | No levels appear; screen shows empty state without crashing. |
| UT-17 | Word Jumble – Game Round Loads | Level 1 game data is seeded with 8+ sentences | 1. Open Word Jumble Level 1. 2. Start the game. | 5 randomly selected sentences appear on the board, shuffled and ready to arrange. |
| UT-18 | Word Jumble – Unavailable Level Handled | No Level 99 data exists | 1. Try to start a Word Jumble round for a level that does not exist. | A clear "game not found" message is shown. |
| UT-19 | Word Jumble – Error Recovery | Database is unavailable | 1. Open Word Jumble and try to start a game. | App shows an error message and does not freeze or crash. |
| UT-20 | Scavenger Hunt – All Scenes Listed | Database has active scavenger scenes | 1. Open Akshar Scavenger Hunt from the Mars planet. 2. Observe the scene list. | All active scenes for Hindi are listed (e.g. Kitchen, Market). |
| UT-21 | Scavenger Hunt – No Active Scenes | No active scenes in the database | 1. Open Scavenger Hunt. 2. Observe the screen. | An empty scene list is shown without crashing. |
| UT-22 | Scavenger Hunt – Error on Database Failure | Database connection fails | 1. Open Scavenger Hunt. 2. Wait for scenes to load. | An error message appears; app remains stable. |
| UT-23 | Scavenger Hunt – Specific Scene Loads | Scene Level 1 is seeded | 1. Open Scavenger Hunt. 2. Select Level 1. | The scene image and hidden letters load correctly for Level 1. |
| UT-24 | Scavenger Hunt – Missing Scene Handled | Scene Level 99 does not exist | 1. Try to open a scene that was never created. | A "scene not found" message is displayed gracefully. |
| UT-25 | Scavenger Hunt – Score Saved After Round | Game is seeded; user finishes a scene | 1. Complete a Scavenger Hunt round. 2. Submit the score. | A success message is shown confirming the score was saved. |
| UT-26 | Scavenger Hunt – Score Submission Missing Data | User tries to submit without required info | 1. Attempt to submit a score without a valid game ID or score value. | An error message appears asking for the missing information. |
| UT-27 | Scavenger Hunt – Score for Deleted Game | The game entry was removed from the database | 1. Try to submit a score referencing a game that no longer exists. | A "game not found" error is shown. |
| UT-28 | Fill the Story – All Levels Listed | Fill the Story game is seeded with levels | 1. Open the Fill the Story game from the Saturn planet. 2. Observe the level list. | All available story levels appear with their title and difficulty. |
| UT-29 | Fill the Story – No Levels Available | No Telugu Fill the Story data is seeded | 1. Switch language to Telugu. 2. Open Fill the Story. | A friendly "no stories found" message is displayed. |
| UT-30 | Fill the Story – Database Error Handled | Database is unavailable | 1. Open Fill the Story. 2. Wait for levels to load. | An error state is shown without crashing. |
| UT-31 | Fill the Story – Specific Story Loads | Level 1 story is seeded | 1. Open Fill the Story. 2. Select Level 1. | The story text loads with blanks to fill and the correct options for each blank. |
| UT-32 | Fill the Story – Missing Level Handled | Level 99 does not exist | 1. Try to open a story level that was never created. | A "story not found" message is shown. |
| UT-33 | Fill the Story – Error During Level Load | Database fails mid-request | 1. Open Fill the Story Level 1. 2. Wait for data to load. | An error message is shown instead of crashing or showing blank content. |
| UT-34 | Consonant Quiz – Question Is Generated | Database has 4+ consonants for Hindi | 1. Open Consonant Quiz (Bubble Shooter). 2. Wait for the first question to appear. | A question is displayed showing an audio clip and 4 letter options to tap. |
| UT-35 | Consonant Quiz – Defaults to Hindi | App language is not specified | 1. Open Consonant Quiz without selecting a language first. | Hindi consonants are used by default for the first question. |
| UT-36 | Consonant Quiz – Not Enough Letters in Database | Only 1 consonant is seeded | 1. Open Consonant Quiz. 2. Wait for the question to load. | A message is shown explaining that there are not enough letters to play yet. |
| UT-37 | Consonant Quiz – Error on Database Failure | Database is unavailable | 1. Open Consonant Quiz. | An error message appears; the game does not freeze. |
| UT-38 | Consonant Quiz – Correct Answer Increases Score | Player has a prior score of 30 | 1. Tap the correct letter option when a question appears. | "Correct!" feedback shown; score increases by 10 to 40. |
| UT-39 | Consonant Quiz – Wrong Answer Keeps Score | Player has a prior score of 20 | 1. Tap the wrong letter option when a question appears. | "Incorrect" feedback shown; score stays at 20. |
| UT-40 | Consonant Quiz – Submission Without Answer | Player skips the answer step | 1. Try to submit a quiz response without selecting a letter. | An error is shown asking for the required answer information. |
| UT-41 | Consonant Quiz – First-Time Player Starts at Zero | No prior score exists for this user | 1. New player answers a question correctly for the first time. | Score starts at 0 and increases to 10 after the correct answer. |
| UT-42 | Consonant Quiz – Player Score Visible | Player has a score of 70 on record | 1. Open the score summary screen in Consonant Quiz. | Score of 70 is displayed correctly for the player. |
| UT-43 | Consonant Quiz – Zero Score for New Player | No score history for this user | 1. Open the score screen as a brand-new player. | Score of 0 is shown; no error or blank appears. |
| UT-44 | Consonant Quiz – Score Screen Missing Inputs | Language not selected | 1. Try to view the score without selecting a language. | An error prompts the player to provide the missing information. |
| UT-45 | Story Time Quiz – All Quizzes Listed | Database has 2 Hindi quizzes | 1. Open Story Time from the Saturn planet. 2. Observe the story selection screen. | All Hindi story quizzes appear in order from Level 1 upward. |
| UT-46 | Story Time Quiz – Empty State for Language | No Telugu quizzes are seeded | 1. Switch to Telugu and open Story Time. | Quiz list appears empty without crashing. |
| UT-47 | Story Time Quiz – Error Loading Quizzes | Database is unavailable | 1. Open Story Time. | An error state is shown; app remains stable. |
| UT-48 | Story Time Quiz – Specific Story Quiz Loads | Level 1 quiz is seeded | 1. Open Story Time. 2. Select a story (e.g. Thirsty Crow Level 1). | The quiz questions for that story load correctly with answer options. |
| UT-49 | Story Time Quiz – Story Not Found | Quiz for Level 99 does not exist | 1. Try to open a story quiz that was never created. | A "quiz not found" message is shown. |
| UT-50 | Story Time Quiz – Error Loading Specific Quiz | Database fails mid-request | 1. Open a specific story quiz. 2. Wait for it to load. | An error message is shown rather than blank or broken content. |
| UT-51 | Story Time Quiz – New Story Can Be Added | Admin or seeder tool is used | 1. Add a new story quiz entry with a title, language, and questions. | The new story appears in the quiz list and can be played. |
| UT-52 | Story Time Quiz – Invalid Story Data Rejected | Incomplete story data is submitted | 1. Try to add a story quiz with missing required fields. | A validation error is returned; the story is not saved. |

---

## Acceptance Tests (Manual UI)

| Test # | Use Case | Pre-conditions | Steps | Expected Result |
|--------|----------|----------------|-------|----------------|
| AT-01 | Planet Path – Sequential Unlock on Earth | App running; all Earth games unplayed | 1. Note that "Trace Vowel" node appears grey and locked. 2. Play "Swara Pair Cards" until completion. 3. Return to the Earth map. | "Trace Vowel" node becomes colourful, bounces, and can now be tapped. |
| AT-02 | Planet Path – Legacy Mars Game Is Removed | Earth Stage completed to unlock Mars | 1. Navigate into the Mars planet. 2. Count the game nodes visible on the path. | Exactly 6 games appear in order: Consonant Quiz, Bubble Shooter, Scavenger Hunt, Whack-a-Letter, Akshara Lab, Varnamala Puzzle. No "Mars Game" card exists. |
| AT-03 | Missing Matra – Blank Shows in Right Place | MongoDB connected and seeded; Missing Matra Level 1 open | 1. Start the game. 2. Observe the word displayed on the card. | The word is shown with a visible blank where the missing matra should be, not anywhere else in the word. |
| AT-04 | Missing Matra – Tapping Correct Answer | A question is displayed with options | 1. Identify the correct matra from the options. 2. Tap it. | The option turns green, the word completes itself, the score increases, and the next word loads after a short delay. |
| AT-05 | Missing Matra – Tapping Wrong Answer | A question is displayed with options | 1. Identify an incorrect matra. 2. Tap it. | The card shakes side to side briefly. Score does not change. The same question remains on screen. |
| AT-06 | Shabd Match – Pair Matching with Line Overlay | Shabd Chitra Match open at Level 2 | 1. Tap a word block. 2. Tap a mismatched image. 3. Tap the correct matching image. | The incorrect tap flashes red. The correct pair shows a dashed line connecting word and image; both lock and cannot be tapped again. |
| AT-07 | Story Time – Telugu Audio Playback | Story Time open; default language set to Hindi | 1. Tap the language toggle to switch to Telugu. 2. Open the "Thirsty Crow" story. 3. Tap the audio icon. | The page updates to English descriptions and Telugu narration plays from audio file without errors. |
| AT-08 | Word Jumble – Arrange and Submit | Word Jumble Level 1 open with sentences loaded | 1. Drag the word tiles into the correct order. 2. Tap the Submit button. | If the order is correct: points are awarded and the next sentence loads. If wrong: a "Try again" message appears and the tiles reset. |
| AT-09 | Planet Themes – Each Planet Has Unique Visual Style | App running; at least Jupiter and Saturn accessible | 1. Navigate into Jupiter. Observe background and colours. 2. Navigate into Saturn. Observe background and colours. | Jupiter has a purple swirling cloud theme. Saturn has a blue and teal crystal/space ice theme. Each looks visually distinct. |
| AT-10 | Stage Hub – Badge Awarded on Planet Completion | All Earth games attempted at least once | 1. Return to the Stage Hub (planet selection screen). 2. Look at the Earth planet card. | A gold badge icon is visible on the Earth card, confirming the planet has been fully explored. |
