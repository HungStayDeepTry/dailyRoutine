-- One learner, signed in on multiple devices. Use the version for compare-and-swap.
CREATE TABLE learner (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  state TEXT NOT NULL CHECK (json_valid(state)),
  version INTEGER NOT NULL DEFAULT 0
);
INSERT INTO learner (id, state) VALUES (1, 'null');

-- Days follow the UTC reset of Workers AI. Quota is independent of study history.
CREATE TABLE ai_usage (
  day TEXT PRIMARY KEY,
  neurons INTEGER NOT NULL CHECK (neurons >= 0)
);
