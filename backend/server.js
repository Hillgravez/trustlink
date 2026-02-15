import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const db = new Database(path.join(__dirname, 'database.db'));

app.use(cors());
app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL,
    company TEXT,
    skills TEXT,
    verificationStatus TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    founderId INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    budget INTEGER NOT NULL,
    duration TEXT NOT NULL,
    skills TEXT NOT NULL,
    status TEXT DEFAULT 'open',
    applicants INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (founderId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId INTEGER NOT NULL,
    workerId INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (projectId) REFERENCES projects(id),
    FOREIGN KEY (workerId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS escrow (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId INTEGER NOT NULL,
    founderId INTEGER NOT NULL,
    workerId INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    releasedAt DATETIME,
    FOREIGN KEY (projectId) REFERENCES projects(id),
    FOREIGN KEY (founderId) REFERENCES users(id),
    FOREIGN KEY (workerId) REFERENCES users(id)
  );
`);

const insertSampleData = db.prepare(`
  SELECT COUNT(*) as count FROM users
`).get();

if (insertSampleData.count === 0) {
  const stmt = db.prepare(`
    INSERT INTO users (name, email, password, role, company, skills, verificationStatus) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run('Sarah Johnson', 'sarah@techstartup.com', 'password123', 'founder', 'TechStartup Inc', null, 'verified');
  stmt.run('Michael Chen', 'michael@design.com', 'password123', 'worker', null, 'UI/UX, Figma, React', 'verified');
  stmt.run('Emily Rodriguez', 'emily@dev.com', 'password123', 'worker', null, 'Node.js, Python, AWS', 'verified');

  const projectStmt = db.prepare(`
    INSERT INTO projects (founderId, title, description, budget, duration, skills, applicants) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  projectStmt.run(1, 'Build E-commerce Mobile App', 'Looking for an experienced developer to build a cross-platform mobile app for our e-commerce business. Must have experience with React Native and payment integrations.', 8000, '3 months', 'React Native, Node.js, Payment APIs', 5);
  projectStmt.run(1, 'Redesign SaaS Dashboard', 'Need a talented UI/UX designer to completely redesign our SaaS dashboard. Focus on user experience and modern design principles.', 5000, '6 weeks', 'UI/UX, Figma, Design Systems', 3);
  projectStmt.run(1, 'DevOps Infrastructure Setup', 'Seeking DevOps engineer to set up CI/CD pipeline and cloud infrastructure for our new product launch.', 6500, '2 months', 'AWS, Docker, Kubernetes, CI/CD', 2);
}

app.get('/api/stats', (req, res) => {
  const founders = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('founder');
  const workers = db.prepare('SELECT COUNT(*) as count FROM users WHERE role = ?').get('worker');
  const projects = db.prepare('SELECT COUNT(*) as count FROM projects').get();

  res.json({
    founders: founders.count + 147,
    workers: workers.count + 324,
    projects: projects.count + 89
  });
});

app.post('/api/signup', (req, res) => {
  const { name, email, password, role, company, skills } = req.body;

  try {
    const stmt = db.prepare(`
      INSERT INTO users (name, email, password, role, company, skills, verificationStatus) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(name, email, password, role, company || null, skills || null, 'pending');
    
    const user = {
      id: result.lastInsertRowid,
      name,
      email,
      role,
      company,
      skills,
      verificationStatus: 'pending'
    };

    res.json({ success: true, user });
  } catch (error) {
    res.json({ success: false, message: 'Email already exists' });
  }
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND password = ?').get(email, password);

  if (user) {
    const { password: _, ...userData } = user;
    res.json({ success: true, user: userData });
  } else {
    res.json({ success: false, message: 'Invalid credentials' });
  }
});

app.get('/api/opportunities', (req, res) => {
  const projects = db.prepare(`
    SELECT p.*, u.name as founderName, u.company 
    FROM projects p 
    JOIN users u ON p.founderId = u.id 
    WHERE p.status = 'open'
    ORDER BY p.createdAt DESC
  `).all();

  res.json(projects);
});

app.get('/api/projects', (req, res) => {
  const { founderId } = req.query;

  const projects = db.prepare('SELECT * FROM projects WHERE founderId = ? ORDER BY createdAt DESC').all(founderId);

  res.json(projects);
});

app.post('/api/projects', (req, res) => {
  const { founderId, title, description, budget, duration, skills } = req.body;

  const stmt = db.prepare(`
    INSERT INTO projects (founderId, title, description, budget, duration, skills) 
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(founderId, title, description, budget, duration, skills);

  res.json({ success: true, projectId: result.lastInsertRowid });
});

app.post('/api/applications', (req, res) => {
  const { projectId, workerId } = req.body;

  const stmt = db.prepare(`
    INSERT INTO applications (projectId, workerId) 
    VALUES (?, ?)
  `);

  stmt.run(projectId, workerId);

  db.prepare('UPDATE projects SET applicants = applicants + 1 WHERE id = ?').run(projectId);

  res.json({ success: true });
});

app.get('/api/applications', (req, res) => {
  const { userId } = req.query;

  const applications = db.prepare(`
    SELECT a.*, p.title as projectTitle, p.description as projectDescription 
    FROM applications a 
    JOIN projects p ON a.projectId = p.id 
    WHERE a.workerId = ?
    ORDER BY a.createdAt DESC
  `).all(userId);

  res.json(applications);
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});