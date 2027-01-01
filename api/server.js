const express = require("express");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const db = require("./database.js");

const app = express();
const HTTP_PORT = process.env.PORT || 8000;
const UPLOADS_DIR = path.join(__dirname, "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
	fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (req, file, cb) => cb(null, UPLOADS_DIR),
	filename: (req, file, cb) => {
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		cb(null, uniqueSuffix + path.extname(file.originalname));
	},
});

const upload = multer({
	storage,
	limits: { fileSize: 5 * 1024 * 1024 }, // Максимум 5 МБ
	fileFilter: (req, file, cb) => {
		const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
		if (allowed.includes(file.mimetype)) {
			cb(null, true);
		} else {
			cb(new Error("Разрешены только изображения (JPEG, PNG, WEBP, GIF)"));
		}
	},
});

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", cors(), express.static(UPLOADS_DIR));

const dbRun = (sql, params = []) =>
	new Promise((resolve, reject) => {
		db.run(sql, params, function (err) {
			if (err) reject(err);
			else resolve(this);
		});
	});

const dbAll = (sql, params = []) =>
	new Promise((resolve, reject) => {
		db.all(sql, params, (err, rows) => {
			if (err) reject(err);
			else resolve(rows);
		});
	});

const dbGet = (sql, params = []) =>
	new Promise((resolve, reject) => {
		db.get(sql, params, (err, row) => {
			if (err) reject(err);
			else resolve(row);
		});
	});

function saveImage(req) {
	if (req.file) {
		return req.file.filename;
	}
	const { imageUrl } = req.body;
	if (imageUrl && imageUrl.startsWith("data:image")) {
		const match = imageUrl.match(/^data:image\/(\w+);base64,(.+)$/);
		if (!match) return null;
		const ext = match[1] === "jpeg" ? "jpg" : match[1];
		const buffer = Buffer.from(match[2], "base64");
		const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
		fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
		return filename;
	}
	return imageUrl || "";
}

function deleteLocalImage(imageUrl) {
	if (!imageUrl || imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
		return;
	}
	const filePath = path.join(UPLOADS_DIR, path.basename(imageUrl));
	fs.unlink(filePath, (err) => {
		if (err && err.code !== "ENOENT") {
			console.error("Ошибка при удалении файла:", err.message);
		}
	});
}

function parseFilters(rawFilters) {
	if (!rawFilters) return [];
	if (Array.isArray(rawFilters)) return rawFilters;
	try {
		const parsed = JSON.parse(rawFilters);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		throw new Error("Некорректный формат фильтров (ожидается JSON-массив)");
	}
}

async function attachFiltersToItem(itemId, filterValues) {
	if (!filterValues.length) return [];
	const placeholders = filterValues.map(() => "?").join(",");
	const rows = await dbAll(`SELECT id, value FROM filters WHERE value IN (${placeholders})`, filterValues);

	for (const row of rows) {
		await dbRun("INSERT INTO item_filters (itemId, filterId) VALUES (?, ?)", [itemId, row.id]);
	}
	return rows.map((row) => row.value);
}

app.get("/api/catalogs", async (req, res) => {
	try {
		const rows = await dbAll("SELECT * FROM catalogs");
		res.json({ data: rows });
	} catch (err) {
		res.status(500).json({ error: err.message });
	}
});

app.post("/api/catalogs", async (req, res) => {
	const name = req.body.name?.trim();
	if (!name) {
		return res.status(400).json({ error: "Название каталога обязательно" });
	}
	try {
		const result = await dbRun("INSERT INTO catalogs (name) VALUES (?)", [name]);
		res.json({
			message: "success",
			data: { id: result.lastID, name },
		});
	} catch (err) {
		if (err.message.includes("UNIQUE constraint failed")) {
			return res.status(409).json({ error: "Каталог с таким именем уже существует." });
		}
		res.status(400).json({ error: err.message });
	}
});

app.delete("/api/catalogs/:id", async (req, res) => {
	try {
		const items = await dbAll("SELECT imageUrl FROM items WHERE catalogId = ?", [req.params.id]);
		const result = await dbRun("DELETE FROM catalogs WHERE id = ?", [req.params.id]);
		items.forEach((item) => deleteLocalImage(item.imageUrl));
		res.json({ message: "catalog deleted", changes: result.changes });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.get("/api/catalogs/:catalogId/items", async (req, res) => {
	try {
		const sql = `
			SELECT i.*, GROUP_CONCAT(f.value) AS filters
			FROM items i
			LEFT JOIN item_filters i_f ON i.id = i_f.itemId
			LEFT JOIN filters f ON i_f.filterId = f.id
			WHERE i.catalogId = ?
			GROUP BY i.id
		`;
		const rows = await dbAll(sql, [req.params.catalogId]);
		const data = rows.map((row) => ({
			...row,
			filters: row.filters ? row.filters.split(",") : [],
		}));
		res.json({ data });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.get("/api/items/all", async (req, res) => {
	try {
		const rows = await dbAll("SELECT * FROM items");
		res.json({ data: rows });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.get("/api/filters", async (req, res) => {
	try {
		const rows = await dbAll("SELECT category, value FROM filters ORDER BY category, value");
		res.json({ data: rows });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.get("/api/items/search", async (req, res) => {
	try {
		const { query, catalogId, filters } = req.query;
		let sql = `
			SELECT i.*, GROUP_CONCAT(f.value) AS filters
			FROM items i
			LEFT JOIN item_filters i_f ON i.id = i_f.itemId
			LEFT JOIN filters f ON i_f.filterId = f.id
		`;
		const conditions = [];
		const params = [];

		if (catalogId) {
			conditions.push("i.catalogId = ?");
			params.push(catalogId);
		}

		if (filters) {
			const filterValues = filters.split(",").filter(Boolean);
			if (filterValues.length > 0) {
				const placeholders = filterValues.map(() => "?").join(",");
				conditions.push(`
					i.id IN (
						SELECT itemId FROM item_filters
						WHERE filterId IN (SELECT id FROM filters WHERE value IN (${placeholders}))
						GROUP BY itemId
						HAVING COUNT(DISTINCT filterId) = ?
					)
				`);
				params.push(...filterValues, filterValues.length);
			}
		}

		if (conditions.length > 0) {
			sql += " WHERE " + conditions.join(" AND ");
		}
		sql += " GROUP BY i.id";

		let rows = await dbAll(sql, params);

		if (query && query.trim()) {
			const q = query.trim().toLowerCase();
			rows = rows.filter(
				(row) =>
					(row.name && row.name.toLowerCase().includes(q)) ||
					(row.description && row.description.toLowerCase().includes(q))
			);
		}

		const data = rows.map((row) => ({
			...row,
			filters: row.filters ? row.filters.split(",") : [],
		}));
		res.json({ data });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.post("/api/items", upload.single("imageFile"), async (req, res) => {
	const { catalogId, name, description, filters } = req.body;
	if (!catalogId || !name?.trim()) {
		return res.status(400).json({ error: "catalogId и name обязательны" });
	}

	let filterValues = [];
	try {
		filterValues = parseFilters(filters);
	} catch (err) {
		return res.status(400).json({ error: err.message });
	}

	const imagePath = saveImage(req);

	try {
		await dbRun("BEGIN TRANSACTION");
		const result = await dbRun(
			"INSERT INTO items (catalogId, name, description, imageUrl) VALUES (?, ?, ?, ?)",
			[catalogId, name.trim(), description || "", imagePath]
		);
		const newItemId = result.lastID;
		const insertedFilters = await attachFiltersToItem(newItemId, filterValues);
		await dbRun("COMMIT");

		res.json({
			message: "success",
			data: {
				id: newItemId,
				catalogId,
				name: name.trim(),
				description: description || "",
				imageUrl: imagePath,
				filters: insertedFilters,
			},
		});
	} catch (err) {
		await dbRun("ROLLBACK").catch(() => {});
		if (req.file) deleteLocalImage(req.file.filename);
		res.status(400).json({ error: err.message });
	}
});

app.put("/api/items/:id", upload.single("imageFile"), async (req, res) => {
	const { id } = req.params;
	const { name, description, filters } = req.body;

	let filterValues = [];
	try {
		filterValues = parseFilters(filters);
	} catch (err) {
		return res.status(400).json({ error: err.message });
	}

	try {
		const existingItem = await dbGet("SELECT * FROM items WHERE id = ?", [id]);
		if (!existingItem) {
			if (req.file) deleteLocalImage(req.file.filename);
			return res.status(404).json({ error: "Элемент не найден" });
		}

		const finalImageUrl = saveImage(req);

		await dbRun("BEGIN TRANSACTION");
		await dbRun("UPDATE items SET name = ?, description = ?, imageUrl = ? WHERE id = ?", [
			name?.trim() || existingItem.name,
			description ?? existingItem.description,
			finalImageUrl,
			id,
		]);
		await dbRun("DELETE FROM item_filters WHERE itemId = ?", [id]);
		const updatedFilters = await attachFiltersToItem(id, filterValues);
		await dbRun("COMMIT");
		if (existingItem.imageUrl && existingItem.imageUrl !== finalImageUrl) {
			deleteLocalImage(existingItem.imageUrl);
		}

		res.json({
			message: "success",
			data: {
				id: Number(id),
				name: name?.trim() || existingItem.name,
				description: description ?? existingItem.description,
				imageUrl: finalImageUrl,
				filters: updatedFilters,
			},
		});
	} catch (err) {
		await dbRun("ROLLBACK").catch(() => {});
		if (req.file) deleteLocalImage(req.file.filename);
		res.status(400).json({ error: err.message });
	}
});

app.delete("/api/items/:id", async (req, res) => {
	try {
		const existingItem = await dbGet("SELECT imageUrl FROM items WHERE id = ?", [req.params.id]);
		const result = await dbRun("DELETE FROM items WHERE id = ?", [req.params.id]);
		if (existingItem?.imageUrl) {
			deleteLocalImage(existingItem.imageUrl);
		}
		res.json({ message: "deleted", changes: result.changes });
	} catch (err) {
		res.status(400).json({ error: err.message });
	}
});

app.use((err, req, res, next) => {
	if (err instanceof multer.MulterError || err) {
		return res.status(400).json({ error: err.message });
	}
	next();
});

app.listen(HTTP_PORT, () => {
	console.log(`Server running on http://localhost:${HTTP_PORT}`);
});

