const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const DBSOURCE = path.join(__dirname, "catalog.db");

const INITIAL_FILTERS = [
	["Цвет", "Светлое"],
	["Цвет", "Темное"],
	["Цвет", "Красное"],
	["Цвет", "Черное"],

	["Фильтрация", "Фильтрованное"],
	["Фильтрация", "Нефильтрованное"],

	["Пастеризация", "Пастеризованное"],
	["Пастеризация", "Непастеризованное"],

	["Стиль", "Эль"],
	["Стиль", "Лагер"],
	["Стиль", "Портер"],
	["Стиль", "Стаут"],
	["Стиль", "IPA"],

	["Злаки", "Пшеничное"],
	["Злаки", "Ячменное"],
	["Злаки", "Ржаное"],
	["Злаки", "Овсяное"],

	["Происхождение", "Беларусь"],
	["Происхождение", "Бельгия"],
	["Происхождение", "Великобритания"],
	["Происхождение", "Германия"],
	["Происхождение", "Ирландия"],
	["Происхождение", "Чехия"],
	["Происхождение", "США"],
	["Происхождение", "Россия"],

	["Крепость", "Легкое"],
	["Крепость", "Среднее"],
	["Крепость", "Крепкое"],
];

const db = new sqlite3.Database(DBSOURCE, (err) => {
	if (err) {
		console.error("Database connection error:", err.message);
		throw err;
	}

	console.log("Connected to the SQLite database.");

	db.serialize(() => {
		db.run("PRAGMA foreign_keys = ON;");

		db.run(`
			CREATE TABLE IF NOT EXISTS catalogs (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				name TEXT NOT NULL UNIQUE
			)
		`);

		db.run(`
			CREATE TABLE IF NOT EXISTS items (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				catalogId INTEGER NOT NULL,
				name TEXT NOT NULL,
				description TEXT,
				imageUrl TEXT,
				FOREIGN KEY (catalogId) REFERENCES catalogs(id) ON DELETE CASCADE,
				UNIQUE (catalogId, name)
			)
		`);

		db.run(
			`
			CREATE TABLE IF NOT EXISTS filters (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				category TEXT NOT NULL,
				value TEXT NOT NULL,
				UNIQUE (category, value)
			)
		`,
			(tableErr) => {
				if (tableErr) return;

				db.get("SELECT COUNT(*) AS count FROM filters", (countErr, row) => {
					if (countErr || !row || row.count > 0) return;

					db.run("BEGIN TRANSACTION;");
					const stmt = db.prepare("INSERT OR IGNORE INTO filters (category, value) VALUES (?, ?)");
					for (const [category, value] of INITIAL_FILTERS) {
						stmt.run(category, value);
					}
					stmt.finalize();
					db.run("COMMIT;", (commitErr) => {
						if (!commitErr) {
							console.log("Initial filters have been added to the database.");
						}
					});
				});
			}
		);

		db.run(`
			CREATE TABLE IF NOT EXISTS item_filters (
				itemId INTEGER NOT NULL,
				filterId INTEGER NOT NULL,
				PRIMARY KEY (itemId, filterId),
				FOREIGN KEY (itemId) REFERENCES items(id) ON DELETE CASCADE,
				FOREIGN KEY (filterId) REFERENCES filters(id) ON DELETE CASCADE
			)
		`);
	});
});

module.exports = db;
