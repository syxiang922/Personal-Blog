const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { requiredAuth } = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const { XUANXUE_CONTEXTS } = require('../services/xuanxueAiContext');

const skillsDir = path.join(__dirname, '..', 'skills');

function ensureSkillsDir() {
  if (!fs.existsSync(skillsDir)) fs.mkdirSync(skillsDir, { recursive: true });
}

router.get('/skills', requiredAuth, checkPermission('skill'), (req, res) => {
  ensureSkillsDir();
  const categories = fs.readdirSync(skillsDir).filter(f => {
    const p = path.join(skillsDir, f);
    return fs.statSync(p).isDirectory();
  });

  function walkDir(dir, category, parentPath = '') {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const result = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const relPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        result.push(...walkDir(fullPath, category, relPath));
      } else if (entry.name.endsWith('.md')) {
        const stat = fs.statSync(fullPath);
        const content = fs.readFileSync(fullPath, 'utf-8');
        const preview = content.replace(/^#.*$/m, '').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
        result.push({
          category,
          path: relPath,
          filename: entry.name,
          name: entry.name.replace(/\.md$/, ''),
          size: stat.size,
          updatedAt: stat.mtime,
          preview,
        });
      }
    }
    return result.sort((a, b) => {
      const aIsChild = a.path.includes('/');
      const bIsChild = b.path.includes('/');
      if (aIsChild !== bIsChild) return aIsChild ? 1 : -1;
      return a.path.localeCompare(b.path);
    });
  }

  const result = [];
  for (const cat of categories.sort()) {
    const catResult = walkDir(path.join(skillsDir, cat), cat);
    result.push(...catResult);
  }
  res.json({ code: 200, data: result });
});

router.get('/skills/contexts', requiredAuth, checkPermission('skill'), (req, res) => {
  const contexts = XUANXUE_CONTEXTS.map(ctx => ({
    key: ctx.key,
    name: ctx.name,
    category: ctx.category,
    files: ctx.files,
  }));
  res.json({ code: 200, data: contexts });
});

router.get('/skills/:category/*file', requiredAuth, checkPermission('skill'), (req, res) => {
  const relPath = Array.isArray(req.params.file) ? req.params.file.join('/') : req.params.file;
  const filePath = path.join(skillsDir, req.params.category, relPath);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  const content = fs.readFileSync(filePath, 'utf-8');
  res.json({ code: 200, data: { category: req.params.category, path: relPath, filename: path.basename(filePath), content } });
});

router.post('/skills', requiredAuth, checkPermission('skill'), (req, res) => {
  const { category, subdir, filename, content } = req.body;
  if (!category || !filename || content === undefined) {
    return res.status(400).json({ code: 400, msg: '参数不完整' });
  }
  const safeFilename = filename.endsWith('.md') ? filename : filename + '.md';
  let catDir = path.join(skillsDir, category);
  if (subdir) catDir = path.join(catDir, subdir);
  const filePath = path.join(catDir, safeFilename);
  if (!filePath.startsWith(skillsDir)) {
    return res.status(403).json({ code: 403, msg: '非法路径' });
  }
  if (!fs.existsSync(catDir)) fs.mkdirSync(catDir, { recursive: true });
  if (fs.existsSync(filePath)) {
    return res.status(409).json({ code: 409, msg: '文件已存在' });
  }
  fs.writeFileSync(filePath, content, 'utf-8');
  res.json({ code: 200, msg: '创建成功' });
});

router.put('/skills/:category/*file', requiredAuth, checkPermission('skill'), (req, res) => {
  const { content } = req.body;
  if (content === undefined) {
    return res.status(400).json({ code: 400, msg: '内容不能为空' });
  }
  const relPath = Array.isArray(req.params.file) ? req.params.file.join('/') : req.params.file;
  const filePath = path.join(skillsDir, req.params.category, relPath);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  fs.writeFileSync(filePath, content, 'utf-8');
  res.json({ code: 200, msg: '保存成功' });
});

router.delete('/skills/:category/*file', requiredAuth, checkPermission('skill'), (req, res) => {
  const relPath = Array.isArray(req.params.file) ? req.params.file.join('/') : req.params.file;
  const filePath = path.join(skillsDir, req.params.category, relPath);
  if (!filePath.startsWith(skillsDir) || !fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, msg: '文件不存在' });
  }
  fs.unlinkSync(filePath);
  res.json({ code: 200, msg: '删除成功' });
});

module.exports = router;