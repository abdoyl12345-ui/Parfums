import { fileURLToPath } from 'node:url';

const telegramToken = process.env.TELEGRAM_BOT_TOKEN || '';
const allowedUserIds = new Set(
  (process.env.TELEGRAM_ALLOWED_USER_IDS || '').split(',').map(value => value.trim()).filter(Boolean)
);
const githubToken = process.env.GITHUB_TOKEN;
const githubOwner = process.env.GITHUB_OWNER || 'abdoyl12345-ui';
const githubRepo = process.env.GITHUB_REPO || 'Parfums';
const githubBranch = process.env.GITHUB_BRANCH || 'main';

export function slugify(value) {
  const ascii = String(value || '')
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return ascii || `perfume-${Date.now()}`;
}

export function parseAddMessage(text) {
  const cleaned = String(text || '').replace(/^\/add(?:@\S+)?\s*/i, '').trim();
  const parts = cleaned.split('|').map(value => value.trim());

  if (!parts[0]) {
    return null;
  }

  const name = parts[0];
  return {
    id: slugify(name),
    name,
    brand: parts[1] || '',
    category: parts[2] || 'عام',
    description: parts[3] || ''
  };
}

async function telegramApi(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${telegramToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();

  if (!response.ok || !data.ok) {
    throw new Error(data.description || `Telegram API error: ${response.status}`);
  }

  return data.result;
}

async function sendMessage(chatId, text) {
  await telegramApi('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML'
  });
}

async function githubApi(method, apiPath, body) {
  const response = await fetch(`https://api.github.com${apiPath}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${githubToken}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || `GitHub API error: ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

async function getGithubFile(filePath) {
  try {
    return await githubApi(
      'GET',
      `/repos/${githubOwner}/${githubRepo}/contents/${filePath}?ref=${encodeURIComponent(githubBranch)}`
    );
  } catch (error) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
}

async function updateGithubFile(filePath, content, message, sha) {
  await githubApi(
    'PUT',
    `/repos/${githubOwner}/${githubRepo}/contents/${filePath}`,
    {
      message,
      content,
      branch: githubBranch,
      ...(sha ? { sha } : {})
    }
  );
}

async function downloadTelegramPhoto(message) {
  const photos = message.photo;
  if (!photos?.length) {
    throw new Error('لم تُرسل صورة.');
  }

  const photo = photos.at(-1);
  const file = await telegramApi('getFile', { file_id: photo.file_id });
  if (!file.file_path) {
    throw new Error('تعذّر جلب ملف الصورة من تيليجرام.');
  }

  const response = await fetch(
    `https://api.telegram.org/file/bot${telegramToken}/${file.file_path}`
  );
  if (!response.ok) {
    throw new Error(`تعذّر تنزيل الصورة: HTTP ${response.status}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 10 * 1024 * 1024) {
    throw new Error('حجم الصورة يتجاوز 10 ميغابايت.');
  }

  return bytes;
}

async function addPerfume(perfume, imageBytes) {
  const imagePath = `images/${perfume.id}.jpg`;
  const jsonPath = 'data/curated-perfumes.json';

  const existingImage = await getGithubFile(imagePath);
  await updateGithubFile(
    imagePath,
    imageBytes.toString('base64'),
    `Add perfume image: ${perfume.name}`,
    existingImage?.sha
  );

  const jsonFile = await getGithubFile(jsonPath);
  if (!jsonFile?.content) {
    throw new Error('تعذّر قراءة data/curated-perfumes.json.');
  }

  const current = JSON.parse(Buffer.from(jsonFile.content, 'base64').toString('utf8'));
  const index = current.findIndex(
    row => row.id === perfume.id || row.name.toLowerCase() === perfume.name.toLowerCase()
  );
  const row = {
    id: perfume.id,
    name: perfume.name,
    brand: perfume.brand,
    category: perfume.category,
    description: perfume.description,
    image: imagePath
  };

  if (index >= 0) {
    current[index] = { ...current[index], ...row };
  } else {
    current.push(row);
  }

  await updateGithubFile(
    jsonPath,
    Buffer.from(`${JSON.stringify(current, null, 2)}\n`).toString('base64'),
    `Update perfume data: ${perfume.name}`,
    jsonFile.sha
  );

  return imagePath;
}

async function handleUpdate(update) {
  const message = update.message;
  if (!message) return;

  const userId = String(message.from?.id || '');
  if (!allowedUserIds.has(userId)) {
    await sendMessage(message.chat.id, 'غير مصرح لك باستخدام هذا البوت.');
    return;
  }

  const text = message.text || message.caption || '';
  if (text.startsWith('/start')) {
    await sendMessage(
      message.chat.id,
      'أرسل صورة العطر مع تعليق بهذا الشكل:\n<code>/add Name | Brand | Category | Description</code>'
    );
    return;
  }

  if (!text.startsWith('/add')) {
    await sendMessage(
      message.chat.id,
      'استخدم الأمر <code>/add Name | Brand | Category | Description</code> مع الصورة.'
    );
    return;
  }

  const perfume = parseAddMessage(text);
  if (!perfume) {
    await sendMessage(message.chat.id, 'اكتب اسم العطر بعد الأمر /add.');
    return;
  }

  if (!message.photo) {
    await sendMessage(
      message.chat.id,
      'أرسل الآن صورة العطر مع هذا النص كتعليق:\n<code>/add ' +
        `${perfume.name} | ${perfume.brand} | ${perfume.category} | ${perfume.description}</code>`
    );
    return;
  }

  await sendMessage(message.chat.id, 'جارٍ رفع الصورة وتحديث بيانات العطر...');
  try {
    const imageBytes = await downloadTelegramPhoto(message);
    const imagePath = await addPerfume(perfume, imageBytes);
    await sendMessage(
      message.chat.id,
      `تمت الإضافة بنجاح: <b>${perfume.name}</b>\nالمسار: <code>${imagePath}</code>`
    );
  } catch (error) {
    await sendMessage(message.chat.id, `تعذّر التنفيذ: ${error.message}`);
  }
}

let offset = 0;

async function poll() {
  while (true) {
    try {
      const updates = await telegramApi('getUpdates', {
        offset,
        timeout: 25,
        allowed_updates: ['message']
      });

      for (const update of updates) {
        offset = update.update_id + 1;
        await handleUpdate(update);
      }
    } catch (error) {
      console.error(error.message);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

const isMainModule = process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  const required = [
    'TELEGRAM_BOT_TOKEN',
    'TELEGRAM_ALLOWED_USER_IDS',
    'GITHUB_TOKEN'
  ];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length) {
    throw new Error(`Missing environment variable(s): ${missing.join(', ')}`);
  }

  void poll();
}
