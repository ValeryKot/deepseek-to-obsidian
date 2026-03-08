# DeepSeek to Obsidian Converter

Converter for transferring chats from DeepSeek to Obsidian notes. Transforms JSON chat export into Markdown files while preserving dialogue structure, dates, and metadata.

**This tool is perfect for Obsidian users** who want to archive their DeepSeek conversations, search through them using Obsidian's powerful search capabilities, and integrate them with knowledge management workflows using plugins like Dataview and Templater.

## Features

- 📅 **Date preservation** — chat creation and update dates in frontmatter and note body
- 🗂️ **Structured output** — user and assistant messages clearly separated
- 📋 **Frontmatter** — metadata for integration with Obsidian plugins (Dataview and others)
- 🔄 **Batch chat processing** — converts all chats from a single JSON file
- 📝 **Safe filenames** — automatic sanitization of special characters
- 🎯 **Hierarchy preservation** — correct handling of tree-structured messages

## Installation

```bash
# Clone or download
npm install

# Or just use directly
node converter.js <input.json>
```

## Usage

### Basic usage

```bash
node converter.js deepseek_export.json
```

### With specified output folder

```bash
node converter.js deepseek_export.json ./my-obsidian-notes
```

### Example with real paths

```bash
# Windows
node converter.js "C:\Users\User\Downloads\deepseek.json" "C:\Users\User\Documents\Obsidian\DeepSeek"

# macOS/Linux
node converter.js ~/Downloads/deepseek.json ~/Documents/Obsidian/DeepSeek
```

## Output file structure

Each chat is saved to a separate Markdown file:

```markdown
---
title: "Chat Title"
date: 2025-06-02T03:30:55.850000+08:00
created: 02.06.2025, 03:30
updated: 02.06.2025, 04:04
chat_id: 6c3162b1-999a-4218-a28e-40e0d90e626f
messages_count: 10
source: deepseek
---

# Chat Title

*Created: 02.06.2025, 03:30*  
*Updated: 02.06.2025, 04:04*

---

## 👤 User

*02.06.2025, 03:30*

Hello!

---

## 🤖 DeepSeek

*02.06.2025, 03:30*  
*Model: deepseek-chat*

Hello! 😊 How can I help you today?

---
```

## Filename format

```
YYYY-MM-DD - Chat Title.md
```

Examples:
- `2025-06-02 - Greeting and Help Offer.md`
- `2025-06-01 - Data Analysis.md`

## Frontmatter fields

| Field | Description |
|-------|-------------|
| `title` | Chat title |
| `date` | ISO creation date |
| `created` | Formatted creation date (EN) |
| `updated` | Formatted update date (EN) |
| `chat_id` | Chat UUID from DeepSeek |
| `messages_count` | Message count |
| `source` | Source (deepseek) |

## Obsidian Integration

### Dataview Plugin

Create a table of all chats:

```dataview
TABLE title, created, updated, messages_count
FROM "DeepSeek"
SORT created DESC
```

### Templater Plugin

Use metadata in templates:

```markdown
<%* if (tp.frontmatter.source === 'deepseek') { %}
> 💬 Chat from DeepSeek from `<% tp.frontmatter.created %>`
<%* } %>
```

## Requirements

- Node.js 14+ (check: `node --version`)

## License

MIT
