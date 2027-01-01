const sqlite3 = require("sqlite3").verbose();
const DBSOURCE = "catalog.db";

const db = new sqlite3.Database(DBSOURCE, (err) => {
	if (err) {
		console.error(err.message);
		throw err;
	} else {
		console.log("Connected to the SQLite database.");

		db.run("PRAGMA foreign_keys = ON;", (pragmaErr) => {
			if (pragmaErr) {
				console.error("Failed to enable foreign keys:", pragmaErr.message);
			}
		});

		db.serialize(() => {
			db.run(`CREATE TABLE IF NOT EXISTS catalogs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE
            )`);

			db.run(`CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                catalogId INTEGER,
                name TEXT,
                description TEXT,
                imageUrl TEXT,
                FOREIGN KEY(catalogId) REFERENCES catalogs(id) ON DELETE CASCADE,
                UNIQUE(catalogId, name)
            )`);

			db.run(
				`CREATE TABLE IF NOT EXISTS filters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT,
                value TEXT UNIQUE
            )`,
				(err) => {
					if (!err) {
						db.get("SELECT COUNT(*) AS count FROM filters", (err, row) => {
							if (row.count === 0) {
								const insert = "INSERT INTO filters (category, value) VALUES (?, ?)";
								db.run(insert, ["Цвет", "Светлое"]);
								db.run(insert, ["Цвет", "Темное"]);
								db.run(insert, ["Цвет", "Красное"]);
								db.run(insert, ["Цвет", "Черное"]);

								db.run(insert, ["Фильтрация", "Фильтрованное"]);
								db.run(insert, ["Фильтрация", "Нефильтрованное"]);

								db.run(insert, ["Пастеризация", "Пастеризованное"]);
								db.run(insert, ["Пастеризация", "Непастеризованное"]);

								// Фильтры для множественного выбора
								db.run(insert, ["Стиль", "Эль"]);
								db.run(insert, ["Стиль", "Лагер"]);
								db.run(insert, ["Стиль", "Портер"]);
								db.run(insert, ["Стиль", "Стаут"]);
								db.run(insert, ["Стиль", "IPA"]);

								db.run(insert, ["Злаки", "Пшеничное"]);
								db.run(insert, ["Злаки", "Ячменное"]);
								db.run(insert, ["Злаки", "Ржаное"]);
								db.run(insert, ["Злаки", "Овсяное"]);

								// СТРАНЫ-ПРОИЗВОДИТЕЛИ
								db.run(insert, ["Происхождение", "Беларусь"]);
								db.run(insert, ["Происхождение", "Бельгия"]);
								db.run(insert, ["Происхождение", "Великобритания"]);
								db.run(insert, ["Происхождение", "Германия"]);
								db.run(insert, ["Происхождение", "Ирландия"]);
								db.run(insert, ["Происхождение", "Чехия"]);
								db.run(insert, ["Происхождение", "США"]);
								db.run(insert, ["Происхождение", "Россия"]);

								db.run(insert, ["Крепость", "Легкое"]);
								db.run(insert, ["Крепость", "Среднее"]);
								db.run(insert, ["Крепость", "Крепкое"]);
								console.log("Initial filters have been added to the database.");
							}
						});
					}
				}
			);

			db.run(`CREATE TABLE IF NOT EXISTS item_filters (
                itemId INTEGER,
                filterId INTEGER,
                PRIMARY KEY (itemId, filterId),
                FOREIGN KEY(itemId) REFERENCES items(id) ON DELETE CASCADE,
                FOREIGN KEY(filterId) REFERENCES filters(id) ON DELETE CASCADE
            )`);
		});
	}
});

module.exports = db;
