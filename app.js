const initializeApp = () => {
  const taskForm = document.getElementById("task-form");
  const taskList = document.getElementById("task-list");
  const focusCount = document.getElementById("focus-count");
  const totalCount = document.getElementById("total-count");
  const focusTask = document.getElementById("focus-task");
  const focusTags = document.getElementById("focus-tags");
  const taskTemplate = document.getElementById("task-template");

  if (!taskForm || !taskList || !taskTemplate) {
    document.body.innerHTML =
      "<main style=\"padding:24px;font-family:system-ui,sans-serif\"><h1>Unable to load the app.</h1><p>Make sure you are opening <strong>index.html</strong> directly or serving the project from a local web server.</p></main>";
    return;
  }

  const tasks = [];

  const keywordSignals = [
    { word: "asap", score: 12 },
    { word: "urgent", score: 14 },
    { word: "today", score: 10 },
    { word: "blocking", score: 16 },
    { word: "client", score: 8 },
    { word: "deadline", score: 10 },
    { word: "board", score: 6 },
  ];

  const impactScores = {
    low: 8,
    medium: 15,
    high: 24,
    critical: 32,
  };

  const effortScores = {
    quick: 10,
    moderate: 6,
    deep: 2,
  };

  const formatDate = (dateString) => {
    if (!dateString) {
      return "No deadline";
    }

    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const daysUntil = (dateString) => {
    if (!dateString) {
      return null;
    }

    const today = new Date();
    const date = new Date(dateString);
    const diff = date.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const scoreDeadline = (dateString) => {
    const days = daysUntil(dateString);
    if (days === null) {
      return 0;
    }
    if (days <= 0) {
      return 28;
    }
    if (days <= 2) {
      return 22;
    }
    if (days <= 5) {
      return 16;
    }
    if (days <= 10) {
      return 10;
    }
    return 6;
  };

  const scoreKeywords = (text) => {
    const lowered = text.toLowerCase();
    return keywordSignals.reduce((total, signal) => {
      if (lowered.includes(signal.word)) {
        return total + signal.score;
      }
      return total;
    }, 0);
  };

  const computeScore = ({ title, notes, impact, effort, deadline }) => {
    const text = `${title} ${notes}`.trim();
    const keywordScore = scoreKeywords(text);
    const deadlineScore = scoreDeadline(deadline);
    const impactScore = impactScores[impact] ?? 0;
    const effortScore = effortScores[effort] ?? 0;

    return keywordScore + deadlineScore + impactScore + effortScore;
  };

  const buildTags = (task) => {
    const tags = [];
    if (task.deadline && daysUntil(task.deadline) <= 2) {
      tags.push("Deadline soon");
    }
    if (scoreKeywords(`${task.title} ${task.notes}`) >= 12) {
      tags.push("High urgency keywords");
    }
    if (task.impact === "critical" || task.impact === "high") {
      tags.push("High impact");
    }
    if (task.effort === "quick") {
      tags.push("Quick win");
    }
    if (tags.length === 0) {
      tags.push("Steady progress");
    }
    return tags;
  };

  const renderInsights = (sortedTasks) => {
    focusTags.innerHTML = "";

    if (sortedTasks.length === 0) {
      focusTask.textContent = "Add tasks to see your AI focus suggestions.";
      return;
    }

    const focus = sortedTasks[0];
    focusTask.textContent = `${focus.title} — ${focus.notes || "No notes"}`;

    buildTags(focus).forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "insight-tag";
      chip.textContent = tag;
      focusTags.appendChild(chip);
    });
  };

  const renderTasks = () => {
    taskList.innerHTML = "";
    const sortedTasks = [...tasks].sort((a, b) => b.score - a.score);

    sortedTasks.forEach((task) => {
      const taskNode = taskTemplate.content.cloneNode(true);
      const card = taskNode.querySelector(".task");
      const title = taskNode.querySelector(".task__title");
      const score = taskNode.querySelector(".task__score");
      const notes = taskNode.querySelector(".task__notes");
      const deadline = taskNode.querySelector(".task__badge--deadline");
      const impact = taskNode.querySelector(".task__badge--impact");
      const effort = taskNode.querySelector(".task__badge--effort");

      title.textContent = task.title;
      score.textContent = `AI score ${task.score}`;
      notes.textContent = task.notes || "No notes provided.";
      deadline.textContent = `Deadline ${formatDate(task.deadline)}`;
      impact.textContent = `Impact ${task.impact}`;
      effort.textContent = `Effort ${task.effort}`;

      if (task.flagged) {
        card.classList.add("task--flagged");
      }

      taskList.appendChild(taskNode);
    });

    const flaggedCount = sortedTasks.filter((task) => task.flagged).length;
    focusCount.textContent = flaggedCount;
    totalCount.textContent = sortedTasks.length;
    renderInsights(sortedTasks);
  };

  const resetForm = () => {
    taskForm.reset();
    document.getElementById("task-impact").value = "medium";
    document.getElementById("task-effort").value = "moderate";
  };

  const addTask = (event) => {
    event.preventDefault();
    const title = document.getElementById("task-title").value.trim();
    const notes = document.getElementById("task-notes").value.trim();
    const deadline = document.getElementById("task-deadline").value;
    const impact = document.getElementById("task-impact").value;
    const effort = document.getElementById("task-effort").value;

    if (!title) {
      return;
    }

    const task = {
      title,
      notes,
      deadline,
      impact,
      effort,
    };

    task.score = computeScore(task);
    task.flagged = task.score >= 60 || (deadline && daysUntil(deadline) <= 1);

    tasks.unshift(task);
    renderTasks();
    resetForm();
  };

  taskForm.addEventListener("submit", addTask);

  const seedTasks = [
    {
      title: "Finalize Q3 board deck",
      notes: "Client presentation, urgent feedback needed",
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().split("T")[0],
      impact: "critical",
      effort: "deep",
    },
    {
      title: "Review onboarding flow metrics",
      notes: "Identify quick wins",
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().split("T")[0],
      impact: "high",
      effort: "moderate",
    },
    {
      title: "Clean up inbox",
      notes: "15 minute sprint",
      deadline: "",
      impact: "low",
      effort: "quick",
    },
  ];

  seedTasks.forEach((task) => {
    task.score = computeScore(task);
    task.flagged = task.score >= 60 || (task.deadline && daysUntil(task.deadline) <= 1);
    tasks.push(task);
  });

  renderTasks();
};

document.addEventListener("DOMContentLoaded", initializeApp);
