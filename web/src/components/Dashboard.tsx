"use client";

import { useMemo, useState } from "react";
import type { FootballData, Match } from "@/lib/football";
import { SmallMatchLanguageModel } from "@/lib/smallLM";
import styles from "./dashboard.module.css";

type Quiz = {
  question: string;
  options: string[];
  answer: string;
  context: string;
};

function buildLessons(matches: Match[]) {
  return matches.slice(0, 6).map((match, index) => ({
    id: match.id,
    title: `${match.homeTeam} vs ${match.awayTeam}`,
    focus: match.lessonHook,
    badge: match.leagueFlag,
    stage: `Module ${index + 1}`,
    difficulty: ["Foundation", "Tactical", "Advanced"][(index + 1) % 3],
  }));
}

function createQuiz(matches: Match[]): Quiz {
  if (matches.length === 0) {
    return {
      question: "Where is the focus match scheduled to be played?",
      options: ["Training Ground", "Virtual Arena", "Undisclosed location"],
      answer: "Training Ground",
      context: "Fallback question",
    };
  }

  const primary = matches[0];
  const distractors = matches.slice(1, 4).map((match) => match.stadium);
  const options = [primary.stadium, ...distractors]
    .filter((option): option is string => Boolean(option))
    .filter((option, index, all) => all.indexOf(option) === index)
    .slice(0, 4);

  while (options.length < 4) {
    options.push("Neutral venue");
  }

  const shuffled = [...options].sort((a, b) => a.localeCompare(b));

  return {
    question: `Where will ${primary.homeTeam} vs ${primary.awayTeam} take place?`,
    options: shuffled,
    answer: primary.stadium,
    context: `${primary.event} in ${primary.league}.`,
  };
}

function calculateProgress(matches: Match[]) {
  const experiencePoints = matches.length * 12;
  const goal = 220;
  const percentage = Math.min(100, Math.round((experiencePoints / goal) * 100));
  return {
    experiencePoints,
    goal,
    percentage,
  };
}

function formatUpdatedAt(timestamp: string, fallbackLabel: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return fallbackLabel;
  }

  const formatter = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `Refreshed ${formatter.format(date)} UTC`;
}

type DashboardProps = {
  data: FootballData;
};

export function Dashboard({ data }: DashboardProps) {
  const { matches, fetchedAt, usingFallback } = data;

  const [quiz] = useState<Quiz>(() => createQuiz(matches));
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");

  const lessons = useMemo(() => buildLessons(matches), [matches]);
  const progress = useMemo(() => calculateProgress(matches), [matches]);

  const languageModel = useMemo(() => new SmallMatchLanguageModel(matches), [matches]);

  const updatedLabel = formatUpdatedAt(
    fetchedAt,
    usingFallback ? "Using fallback data" : "Refreshed just now",
  );

  const handleQuizSelection = (option: string) => {
    setSelectedAnswer(option);
    if (option === quiz.answer) {
      setFeedback("Correct! Pin the venue in your mind to anchor tactical context.");
    } else {
      setFeedback(`Almost! Bookmark that ${quiz.answer} is the venue.`);
    }
  };

  const handleAskTutor = () => {
    const output = languageModel.respond(prompt);
    setResponse(output);
  };

  return (
    <div className={styles.wrapper}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.pill}>
            <span role="img" aria-hidden="true">
              🧠
            </span>
            FootyLingo Coach
          </div>
          <h1 className={styles.heroHeading}>
            Train your football IQ with Duolingo-style match drills.
          </h1>
          <p className={styles.heroSubheading}>
            Daily micro-lessons help you read matches like an analyst. Blend live fixtures, tactical
            flashcards, and a playful language model that riffs on upcoming storylines.
          </p>
        </div>
        <div className={styles.heroStats}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Active Fixtures</span>
            <span className={styles.statValue}>{matches.length}</span>
            <span className={styles.sectionSubtitle}>{updatedLabel}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>XP Generated</span>
            <span className={styles.statValue}>{progress.experiencePoints}</span>
            <span className={styles.sectionSubtitle}>Goal {progress.goal} XP</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Mini LM Mode</span>
            <span className={styles.statValue}>{usingFallback ? "Offline" : "Live"}</span>
            <span className={styles.sectionSubtitle}>
              {usingFallback ? "Cached learning pack" : "Web-sourced knowledge"}
            </span>
          </div>
        </div>
      </section>

      <div className={styles.grid}>
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Upcoming Match Capsules</h2>
            <p className={styles.sectionSubtitle}>
              Swipe through fixtures, then attack the tactical hook like a Duolingo streak.
            </p>
          </div>
          <div className={styles.matchGrid}>
            {matches.map((match) => (
              <article key={match.id} className={styles.matchCard}>
                <div className={styles.matchMeta}>
                  <span className={styles.leagueBadge}>
                    <span role="img" aria-hidden="true">
                      {match.leagueFlag}
                    </span>
                    {match.league}
                  </span>
                  <span>{match.formattedDate}</span>
                </div>
                <div className={styles.teams}>
                  <p className={styles.teamName}>{match.homeTeam}</p>
                  <div className={styles.vsBadge}>vs</div>
                  <p className={styles.teamName} style={{ textAlign: "right" }}>
                    {match.awayTeam}
                  </p>
                </div>
                <div className={styles.matchDetails}>
                  <span>{match.kickoffLabel}</span>
                  <span>
                    {match.stadium} ・ {match.country}
                  </span>
                </div>
                <div className={styles.storyline}>
                  <strong>{match.headline}</strong>
                  <br />
                  {match.storyline}
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className={styles.twoColumn}>
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Lesson Track</h2>
              <p className={styles.sectionSubtitle}>
                Bite-sized drills built from real fixtures, just like language streaks.
              </p>
            </div>
            <div className={styles.lessonGrid}>
              {lessons.map((lesson) => (
                <article key={lesson.id} className={styles.lessonCard}>
                  <span className={styles.lessonMeta}>
                    <span>
                      {lesson.stage} ・ {lesson.difficulty}
                    </span>
                    <span role="img" aria-hidden="true">
                      {lesson.badge}
                    </span>
                  </span>
                  <h3 className={styles.lessonTitle}>{lesson.title}</h3>
                  <p className={styles.lessonBody}>{lesson.focus}</p>
                  <span className={styles.lessonMeta}>
                    <span>+15 XP</span>
                    <span>Streak ready</span>
                  </span>
                </article>
              ))}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.progressCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Progress Pulse</h2>
                <p className={styles.sectionSubtitle}>
                  Translate match notes into XP. Keep the streak glowing.
                </p>
              </div>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <div className={styles.progressMeta}>
                <span>{progress.experiencePoints} XP earned</span>
                <span>{progress.goal} XP target</span>
              </div>
              <div className={styles.metaRow}>
                <span>Daily streak: 6 flames 🔥</span>
                <span>Coach mode: Analyst Lite</span>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.twoColumn}>
          <section className={styles.section}>
            <div className={styles.quizCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Match Quiz</h2>
                <p className={styles.sectionSubtitle}>{quiz.context}</p>
              </div>
              <p className={styles.quizQuestion}>{quiz.question}</p>
              <div className={styles.quizOptions}>
                {quiz.options.map((option) => {
                  const isSelected = selectedAnswer === option;
                  const isCorrect = isSelected && option === quiz.answer;
                  const isIncorrect = isSelected && option !== quiz.answer;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleQuizSelection(option)}
                      className={[
                        styles.quizButton,
                        isCorrect ? styles.quizButtonCorrect : "",
                        isIncorrect ? styles.quizButtonIncorrect : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span>{option}</span>
                      {isCorrect && (
                        <span role="img" aria-label="Correct">
                          ✅
                        </span>
                      )}
                      {isIncorrect && (
                        <span role="img" aria-label="Incorrect">
                          ❌
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {feedback && <p className={styles.feedback}>{feedback}</p>}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.lmCard}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Ask the Match Mentor</h2>
                <p className={styles.sectionSubtitle}>
                  Our tiny JS language model builds riffs from live match data. Prompt it like a
                  coach.
                </p>
              </div>
              <div className={styles.lmControl}>
                <div className={styles.lmInputRow}>
                  <input
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    placeholder="e.g. What should I watch for in Arsenal&apos;s press?"
                    className={styles.lmInput}
                  />
                  <button type="button" onClick={handleAskTutor} className={styles.lmButton}>
                    Generate Insight
                  </button>
                </div>
                {response && <div className={styles.lmResponse}>{response}</div>}
              </div>
              <div className={styles.metaRow}>
                <span>Model: FootyLM-XS (Bigram)</span>
                <span>{matches.length} match docs</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
