const express = require("express");
const app = express();
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const db = require("./database.js");
const fs = require("fs");

const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, "uploads/");
	},
	filename: (req, file, cb) => {
		const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
		cb(null, uniqueSuffix + path.extname(file.originalname));
	},
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use("/uploads", cors(), express.static(path.join(__dirname, "uploads")));
// const frontendPath = path.join(__dirname, "dist");
// app.use(express.static(frontendPath));
const HTTP_PORT = 8000;
app.listen(HTTP_PORT, () => {
	console.log(`Server running on http://localhost:${HTTP_PORT}`);
});

app.get("/api/catalogs", (req, res) => {
	const sql = "SELECT * FROM catalogs";
	db.all(sql, [], (err, rows) => {
		if (err) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.json({ data: rows });
	});
});

app.post("/api/catalogs", (req, res) => {
	const { name } = req.body;
	if (!name) {
		res.status(400).json({ error: "Missing name" });
		return;
	}
	const sql = "INSERT INTO catalogs (name) VALUES (?)";
	db.run(sql, [name], function (err) {
		if (err) {
			if (err.message.includes("UNIQUE constraint failed")) {
				res.status(409).json({ error: "Каталог с таким именем уже существует." });
			} else {
				res.status(400).json({ error: err.message });
			}
			return;
		}
		res.json({
			message: "success",
			data: { id: this.lastID, name },
		});
	});
});

app.get("/api/catalogs/:catalogId/items", (req, res) => {
	const { catalogId } = req.params;
	const sql = `
        SELECT
            i.*, 
            GROUP_CONCAT(f.value) AS filters
        FROM items i
        LEFT JOIN item_filters i_f ON i.id = i_f.itemId
        LEFT JOIN filters f ON i_f.filterId = f.id
        WHERE i.catalogId = ?
        GROUP BY i.id
    `;
	db.all(sql, [catalogId], (err, rows) => {
		if (err) {
			return res.status(400).json({ error: err.message });
		}
		const data = rows.map((row) => ({
			...row,
			filters: row.filters ? row.filters.split(",") : [],
		}));
		res.json({ data });
	});
});

app.get("/api/items/all", (req, res) => {
	const sql = "SELECT * FROM items";
	db.all(sql, [], (err, rows) => {
		if (err) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.json({ data: rows });
	});
});

app.get("/api/filters", (req, res) => {
	const sql = "SELECT category, value FROM filters ORDER BY category, value";
	db.all(sql, [], (err, rows) => {
		if (err) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.json({ data: rows });
	});
});

app.post("/api/items", upload.single("imageFile"), (req, res) => {
	const { catalogId, name, description, imageUrl, filters } = req.body;
	let imagePath = imageUrl;

	if (req.file) {
		imagePath = req.file.filename;
	} else if (imageUrl && imageUrl.startsWith("data:image")) {
		const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, "");
		const buffer = Buffer.from(base64Data, "base64");
		const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
		const filename = uniqueSuffix + ".jpg";
		fs.writeFileSync(path.join(__dirname, "uploads", filename), buffer);
		imagePath = filename;
	}

	db.serialize(() => {
		db.run("BEGIN TRANSACTION;");

		const insertItemSql = "INSERT INTO items (catalogId, name, description, imageUrl) VALUES (?, ?, ?, ?)";
		db.run(insertItemSql, [catalogId, name, description, imagePath], function (err) {
			if (err) {
				db.run("ROLLBACK;");
				return res.status(400).json({ error: err.message });
			}
			const newItemId = this.lastID;

			if (filters) {
				const filterValues = JSON.parse(filters);
				const getFilterIdsSql = `SELECT id, value FROM filters WHERE value IN (${filterValues
					.map(() => "?")
					.join(",")})`;
				db.all(getFilterIdsSql, filterValues, (err, rows) => {
					if (err) {
						db.run("ROLLBACK;");
						return res.status(400).json({ error: err.message });
					}
					const filterIds = rows.map((row) => row.id);
					const insertItemFilterSql = "INSERT INTO item_filters (itemId, filterId) VALUES (?, ?)";

					if (filterIds.length > 0) {
						filterIds.forEach((filterId) => {
							db.run(insertItemFilterSql, [newItemId, filterId], (err) => {
								if (err) {
									console.error("Error inserting item_filter:", err);
								}
							});
						});
					}

					db.run("COMMIT;", (commitErr) => {
						if (commitErr) {
							return res.status(500).json({ error: commitErr.message });
						}
						const insertedFilters = rows.map((row) => row.value);
						res.json({
							message: "success",
							data: { id: newItemId, catalogId, name, description, imageUrl: imagePath, filters: insertedFilters },
						});
					});
				});
			} else {
				db.run("COMMIT;", (commitErr) => {
					if (commitErr) {
						return res.status(500).json({ error: commitErr.message });
					}
					res.json({
						message: "success",
						data: { id: newItemId, catalogId, name, description, imageUrl: imagePath, filters: [] },
					});
				});
			}
		});
	});
});

app.put("/api/items/:id", upload.single("imageFile"), (req, res) => {
	const { id } = req.params;
	const { name, description, imageUrl, filters } = req.body;
	let finalImageUrl = imageUrl;

	if (req.file) {
		finalImageUrl = req.file.filename;
	} else if (imageUrl && imageUrl.startsWith("data:image")) {
		const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, "");
		const buffer = Buffer.from(base64Data, "base64");
		const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
		const filename = uniqueSuffix + ".jpg";
		fs.writeFileSync(path.join(__dirname, "uploads", filename), buffer);
		finalImageUrl = filename;
	}

	db.serialize(() => {
		db.run("BEGIN TRANSACTION;");

		const updateItemSql = `UPDATE items SET name = ?, description = ?, imageUrl = ? WHERE id = ?`;
		db.run(updateItemSql, [name, description, finalImageUrl, id], function (err) {
			if (err) {
				db.run("ROLLBACK;");
				return res.status(400).json({ error: err.message });
			}

			db.run("DELETE FROM item_filters WHERE itemId = ?", [id], (deleteErr) => {
				if (deleteErr) {
					db.run("ROLLBACK;");
					return res.status(400).json({ error: deleteErr.message });
				}

				if (filters) {
					const filterValues = JSON.parse(filters);
					const getFilterIdsSql = `SELECT id, value FROM filters WHERE value IN (${filterValues
						.map(() => "?")
						.join(",")})`;
					db.all(getFilterIdsSql, filterValues, (err, rows) => {
						if (err) {
							db.run("ROLLBACK;");
							return res.status(400).json({ error: err.message });
						}
						const filterIds = rows.map((row) => row.id);
						const insertItemFilterSql = "INSERT INTO item_filters (itemId, filterId) VALUES (?, ?)";

						if (filterIds.length > 0) {
							filterIds.forEach((filterId) => {
								db.run(insertItemFilterSql, [id, filterId], (err) => {
									if (err) {
										console.error("Error inserting item_filter:", err);
									}
								});
							});
						}

						db.run("COMMIT;", (commitErr) => {
							if (commitErr) {
								return res.status(500).json({ error: commitErr.message });
							}
							const updatedFilters = rows.map((row) => row.value);
							res.json({
								message: "success",
								data: { id, name, description, imageUrl: finalImageUrl, filters: updatedFilters },
							});
						});
					});
				} else {
					db.run("COMMIT;", (commitErr) => {
						if (commitErr) {
							return res.status(500).json({ error: commitErr.message });
						}
						res.json({
							message: "success",
							data: { id, name, description, imageUrl: finalImageUrl, filters: [] },
						});
					});
				}
			});
		});
	});
});

app.delete("/api/items/:id", (req, res) => {
	const sql = "DELETE FROM items WHERE id = ?";
	db.run(sql, req.params.id, function (err) {
		if (err) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.json({ message: "deleted", changes: this.changes });
	});
});

app.delete("/api/catalogs/:id", (req, res) => {
	const { id } = req.params;
	const sql = "DELETE FROM catalogs WHERE id = ?";
	db.run(sql, [id], function (err) {
		if (err) {
			res.status(400).json({ error: err.message });
			return;
		}
		res.json({
			message: "catalog deleted",
			changes: this.changes,
		});
	});
});

app.get("/api/items/search", (req, res) => {
	const { query, catalogId, filters } = req.query;

	let sql = `
    SELECT i.*, GROUP_CONCAT(f.value) AS filters
    FROM items i
    LEFT JOIN item_filters i_f ON i.id = i_f.itemId
    LEFT JOIN filters f ON i_f.filterId = f.id
  `;
	const conditions = [];
	const params = [];

	if (query) {
		conditions.push("(LOWER(i.name) LIKE LOWER(?) OR LOWER(i.description) LIKE LOWER(?))");
		params.push(`%${query}%`, `%${query}%`);
	}

	if (catalogId) {
		conditions.push("i.catalogId = ?");
		params.push(catalogId);
	}

	if (filters) {
		const filterValues = filters.split(",");
		const filterPlaceholders = filterValues.map(() => "?").join(",");
		conditions.push(`
      i.id IN (
        SELECT itemId FROM item_filters
        WHERE filterId IN (SELECT id FROM filters WHERE value IN (${filterPlaceholders}))
        GROUP BY itemId
        HAVING COUNT(DISTINCT filterId) = ?
      )
    `);
		params.push(...filterValues, filterValues.length);
	}

	if (conditions.length > 0) {
		sql += " WHERE " + conditions.join(" AND ");
	}

	sql += " GROUP BY i.id";

	db.all(sql, params, (err, rows) => {
		if (err) {
			return res.status(400).json({ error: err.message });
		}
		const data = rows.map((row) => ({
			...row,
			filters: row.filters ? row.filters.split(",") : [],
		}));
		res.json({ data });
	});
});
// app.get("*", (req, res) => {
// 	res.sendFile(path.join(frontendPath, "index.html"));
// });
