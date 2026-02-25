const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_NAME = process.env.DB_NAME || "controle_etanol";
const JWT_SECRET = process.env.JWT_SECRET || "troque_isto_para_uma_chave_secreta";

let db;

// Inicializa DB: cria database se necessário e as tabelas
const initDb = () => {
    const rootConn = mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        multipleStatements: true
    });

    rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`, (err) => {
        if (err) {
            console.error("Erro criando database:", err);
            process.exit(1);
        }

        db = mysql.createConnection({
            host: DB_HOST,
            user: DB_USER,
            password: DB_PASSWORD,
            database: DB_NAME,
            multipleStatements: true
        });

        const createTables = `
        CREATE TABLE IF NOT EXISTS bombas_motores (
            id INT AUTO_INCREMENT PRIMARY KEY,
            quantidade INT,
            equipamento VARCHAR(255),
            area VARCHAR(100),
            manut_eletrica VARCHAR(255),
            manut_mecanica VARCHAR(255),
            bomba VARCHAR(255),
            bomba_manutencao TINYINT(1) DEFAULT 0,
            motor VARCHAR(255),
            motor_manutencao TINYINT(1) DEFAULT 0,
            anotacoes TEXT,
            comentario_oficina TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(100) UNIQUE,
            password_hash VARCHAR(255),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        `;

        db.query(createTables, (err2) => {
            if (err2) {
                console.error("Erro criando tabelas:", err2);
                process.exit(1);
            }

            // Garante usuário admin padrão caso não exista
            const defaultUser = "admin";
            const defaultPass = process.env.DEFAULT_ADMIN_PASS || "Fiordelice2026!";

            db.query("SELECT COUNT(*) AS cnt FROM users WHERE username = ?", [defaultUser], (err3, results) => {
                if (err3) {
                    console.error(err3);
                    return;
                }

                if (results[0].cnt === 0) {
                    const hash = bcrypt.hashSync(defaultPass, 10);
                    db.query("INSERT INTO users (username, password_hash) VALUES (?, ?)", [defaultUser, hash], (err4) => {
                        if (err4) console.error("Erro inserindo usuário padrão:", err4);
                        else console.log(`Usuário padrão criado: ${defaultUser}`);
                    });
                } else {
                    console.log("Usuário admin já existe");
                }
            });
        });
    });
};

initDb();

// Autenticação JWT
const authenticateToken = (req, res, next) => {
    const auth = req.headers["authorization"];
    if (!auth) return res.status(401).json({ error: "Token não informado" });
    const token = auth.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Token inválido" });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Token inválido ou expirado" });
        req.user = user;
        next();
    });
};

app.post("/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Usuário e senha são obrigatórios" });

    db.query("SELECT * FROM users WHERE username = ?", [username], (err, results) => {
        if (err) return res.status(500).json({ error: err });
        if (results.length === 0) return res.status(401).json({ error: "Credenciais inválidas" });

        const user = results[0];
        bcrypt.compare(password, user.password_hash, (bErr, match) => {
            if (bErr) return res.status(500).json({ error: bErr });
            if (!match) return res.status(401).json({ error: "Credenciais inválidas" });

            const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '8h' });
            res.json({ token, username: user.username });
        });
    });
});

app.post("/adicionar", authenticateToken, (req, res) => {
    const dados = req.body;

    const sql = `
        INSERT INTO bombas_motores 
        (quantidade, equipamento, area, manut_eletrica, manut_mecanica,
         bomba, bomba_manutencao, motor, motor_manutencao,
         anotacoes, comentario_oficina)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [
        dados.quantidade,
        dados.equipamento,
        dados.area,
        dados.manut_eletrica,
        dados.manut_mecanica,
        dados.bomba,
        dados.bomba_manutencao,
        dados.motor,
        dados.motor_manutencao,
        dados.anotacoes,
        dados.comentario_oficina
    ], (err, result) => {
        if (err) {
            res.status(500).send(err);
        } else {
            res.send("Registro salvo com sucesso!");
        }
    });
});

app.get("/listar", authenticateToken, (req, res) => {
    db.query("SELECT * FROM bombas_motores ORDER BY created_at DESC", (err, result) => {
        if (err) res.status(500).send(err);
        else res.json(result);
    });
});

app.get("/me", authenticateToken, (req, res) => {
    res.json({ username: req.user.username });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Servidor rodando na porta ${port}`);
    console.log(`Credenciais padrão: usuário 'admin', se não alterado senha em DEFAULT_ADMIN_PASS ou 'Fiordelice2026!'`);
});