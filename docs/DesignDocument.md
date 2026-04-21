# Design Model

Based on the provided team UML diagram, the system is architected around robust database models managing user profiles, progression tracking, educational content catalogs, and specific game session parameters.

## UML Class Diagram

```mermaid
classDiagram
    class User_Player {
        -String email
        -String playerName
        -String language
        -Number age
        -Number totalScore
        -Array achievements
        -Date lastActive
        +comparePassword() Boolean
    }

    class ProgressionSystem {
        -String userId
        -String gameType
        -Number level
        -Number score
        -Number stars
        -Number accuracy
        +recordScore()
        +updateLeaderboard()
    }

    class EducationalContent {
        -String id
        -String combined
        -String meaning
        -String symbol
        -String audioUrl
        -String category
        -Number levelIntroduced
        +provideLessonData()
    }

    class GameConfigurations {
        -String gameId
        -String title
        -Mixed gameData
        -Number timeLimit
        -Array questions
        -Array wordBank
        +initiateGameSession()
        +validateWinCondition()
    }

    User_Player "1" --> "*" ProgressionSystem : tracks/maintains
    ProgressionSystem "*" --> "1" GameConfigurations : completes
    GameConfigurations "*" --> "*" EducationalContent : references/uses
```

## Class Descriptions

| Class | Specifications |
| :--- | :--- |
| **<Class No. 1><br/>User / Player Models** | **Class state**<br/>• Maps to `User` and `Player` schemas.<br/>• Maintains vital authentication data (`email`, `comparePassword`), universal settings (`language`, `age`), and overall gamification stats (`totalScore`, `stats`, `achievements`, `bestStreak`).<br/><br/>**Class behavior**<br/>• `comparePassword()`: Validates hashed login credentials.<br/>• Maintains the primary linkage to all foreign keys across the progressive tables. |
| **<Class No. 2><br/>Progression Tracking** | **Class state**<br/>• Maps to `Score`, `Progress`, and `Leaderboard` schemas.<br/>• Maintains granular performance across specific games (`gameType`, `score`, `stars`, `currentLevel`). Holds arrays of completed quizzes.<br/><br/>**Class behavior**<br/>• Records completion of individual components (Generic games, Crosswords, Consonants, Quizzes).<br/>• Computes leaderboard standing (`totalScore`, `accuracy`). |
| **<Class No. 3><br/>Educational Content** | **Class state**<br/>• Maps to the vast linguistic dictionary schemas: `HindiWord`, `TeluguWord`, `Consonant`, `Swara`, `HindiMatra`, `TeluguMatra`, and `Lesson`.<br/>• Maintains specific characters (`symbol`, `letter`), definitions (`combined`, `meaning`), phonetics (`audioUrl`, `audioBase64`), and indexing (`category`, `levelIntroduced`).<br/><br/>**Class behavior**<br/>• Forms the foundational dataset that "teaches" lessons. Is queried comprehensively by the backend to feed game boards dynamic questions without hardcoding logic. |
| **<Class No. 4><br/>Game logic & Configs** | **Class state**<br/>• Maps to `Game`, `GameConfig`, `Quiz`, `Question`, `Crossword`, and `MarsGame` schemas.<br/>• Maintains strict state machines for gameplay mechanics (`timeLimit`, `pointsPerCorrect`, `numberOfRounds`), and nested layouts (e.g., `wordBank`, `CrosswordSlot`, `orientation`, `row`, `col`).<br/><br/>**Class behavior**<br/>• Orchestrates UI instantiation by feeding specific rule sets and filtered `EducationalContent` arrays (like `questions: Array(Question)`) directly to the active React component session. |
