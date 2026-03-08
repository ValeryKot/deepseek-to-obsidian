#!/usr/bin/env node

/**
 * DeepSeek Chat to Obsidian Markdown Converter
 * Converts DeepSeek chat JSON export to Markdown files for Obsidian
 */

const fs = require('fs');
const path = require('path');

/**
 * Formats date from ISO string to readable format
 */
function formatDate(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Formats date for filename (YYYY-MM-DD)
 */
function formatDateForFilename(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toISOString().split('T')[0];
}

/**
 * Escapes special Markdown characters
 */
function escapeMarkdown(text) {
    return text
        .replace(/\\/g, '\\\\')
        .replace(/\*/g, '\\*')
        .replace(/_/g, '\\_')
        .replace(/\[/g, '\\[')
        .replace(/\]/g, '\\]')
        .replace(/</g, '\\<')
        .replace(/>/g, '\\>');
}

/**
 * Creates a safe filename
 */
function sanitizeFilename(title) {
    return title
        .replace(/[<>:"/\\|?*]/g, '_')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 100);
}

/**
 * Builds flat message list from tree-structured mapping
 * Sorts by inserted_at date
 */
function buildMessageList(mapping) {
    const messages = [];
    
    for (const [key, node] of Object.entries(mapping)) {
        if (key === 'root' || !node.message) continue;
        
        const msg = node.message;
        const fragments = msg.fragments || [];
        
        for (const fragment of fragments) {
            messages.push({
                id: node.id,
                type: fragment.type,
                content: fragment.content,
                inserted_at: msg.inserted_at,
                model: msg.model
            });
        }
    }
    
    // Sort by date
    return messages.sort((a, b) => {
        return new Date(a.inserted_at) - new Date(b.inserted_at);
    });
}

/**
 * Converts one chat to Markdown
 */
function convertChatToMarkdown(chat) {
    const messages = buildMessageList(chat.mapping);
    
    if (messages.length === 0) {
        console.warn(`⚠️  Chat "${chat.title}" contains no messages`);
        return null;
    }
    
    // Chat creation date - take from first message or chat field
    const chatDate = chat.inserted_at || messages[0]?.inserted_at;
    const formattedDate = formatDate(chatDate);
    const dateForFilename = formatDateForFilename(chatDate);
    
    // Build frontmatter
    const frontmatter = [
        '---',
        `title: "${chat.title.replace(/"/g, '\\"')}"`,
        `date: ${chatDate}`,
        `created: ${formattedDate}`,
        `updated: ${formatDate(chat.updated_at)}`,
        `chat_id: ${chat.id}`,
        `messages_count: ${messages.length}`,
        'source: deepseek',
        '---',
        ''
    ].join('\n');
    
    // Build content
    const content = [];
    content.push(`# ${chat.title}`);
    content.push('');
    content.push(`*Created: ${formattedDate}*  `);
    content.push(`*Updated: ${formatDate(chat.updated_at)}*`);
    content.push('');
    content.push('---');
    content.push('');
    
    for (const msg of messages) {
        const msgDate = formatDate(msg.inserted_at);
        
        if (msg.type === 'REQUEST') {
            content.push('');
            content.push('## 👤 User');
            content.push('');
            content.push(`*${msgDate}*`);
            content.push('');
            content.push(msg.content);
        } else if (msg.type === 'RESPONSE') {
            content.push('');
            content.push('## 🤖 DeepSeek');
            content.push('');
            content.push(`*${msgDate}*  `);
            content.push(`*Model: ${msg.model || 'deepseek-chat'}*`);
            content.push('');
            content.push(msg.content);
        }
        
        content.push('');
        content.push('---');
    }
    
    return {
        filename: `${dateForFilename} - ${sanitizeFilename(chat.title)}.md`,
        content: frontmatter + content.join('\n')
    };
}

/**
 * Main conversion function
 */
function convert(inputFile, outputDir) {
    console.log(`📖 Reading file: ${inputFile}`);
    
    // Read input file
    const rawData = fs.readFileSync(inputFile, 'utf8');
    let chats;
    
    try {
        chats = JSON.parse(rawData);
    } catch (e) {
        console.error('❌ JSON parsing error:', e.message);
        process.exit(1);
    }
    
    // Ensure it's an array
    if (!Array.isArray(chats)) {
        console.error('❌ Expected an array of chats in the JSON file');
        process.exit(1);
    }
    
    console.log(`📊 Chats found: ${chats.length}`);
    
    // Create output directory
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
        console.log(`📁 Directory created: ${outputDir}`);
    }
    
    let convertedCount = 0;
    let skippedCount = 0;
    
    for (const chat of chats) {
        const result = convertChatToMarkdown(chat);
        
        if (result) {
            const outputPath = path.join(outputDir, result.filename);
            
            // If file already exists, add counter
            let finalPath = outputPath;
            let counter = 1;
            while (fs.existsSync(finalPath)) {
                const ext = path.extname(outputPath);
                const base = outputPath.slice(0, -ext.length);
                finalPath = `${base} (${counter})${ext}`;
                counter++;
            }
            
            fs.writeFileSync(finalPath, result.content, 'utf8');
            console.log(`✅ Saved: ${path.basename(finalPath)}`);
            convertedCount++;
        } else {
            skippedCount++;
        }
    }
    
    console.log('');
    console.log('📋 Result:');
    console.log(`   ✅ Converted: ${convertedCount}`);
    console.log(`   ⚠️  Skipped: ${skippedCount}`);
    console.log(`   📁 Saved to: ${outputDir}`);
}

// CLI interface
function showHelp() {
    console.log(`
DeepSeek to Obsidian Converter

Usage:
  node converter.js <input.json> [output-directory]

Arguments:
  input.json        Path to JSON file with DeepSeek chat export
  output-directory  Folder to save Markdown files (default: ./obsidian-notes)

Examples:
  node converter.js deepseek_export.json
  node converter.js deepseek_export.json ./my-notes
  node converter.js ~/Downloads/deepseek.json ~/Documents/Obsidian/DeepSeek
`);
}

// Entry point
const args = process.argv.slice(2);

if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
}

const inputFile = args[0];
const outputDir = args[1] || './obsidian-notes';

// Check input file exists
if (!fs.existsSync(inputFile)) {
    console.error(`❌ File not found: ${inputFile}`);
    process.exit(1);
}

convert(inputFile, outputDir);
