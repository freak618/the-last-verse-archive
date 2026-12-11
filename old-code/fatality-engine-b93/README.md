# fatality engine files changed in b93

e41.js is new: Jokesta's crow finishers, the crow flock system, and the Crow Swarm (334) upgrade to real crow art. Changed: runner.js (reg keeps an `only` fighter id), api.js (a fighter with his own finishers only draws those; FIN_ALSO adds shared ones to him; nobody else draws an `only` finisher), core.js (opt-in `rb` flag so a turned piece lands by its turned size), build.py (e41.js before api.js). The rest of the engine source is unchanged from the working copy.
