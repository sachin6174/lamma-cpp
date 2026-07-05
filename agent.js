import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const OLLAMA_URL = 'http://localhost:11434/api/chat';
const MODEL = 'huihui_ai/deepseek-r1-abliterated:32b';

const SYSTEM_PROMPT = `You are a helpful agentic assistant. You have access to tools that let you inspect the system and run tasks.

You must follow this protocol:
1. State your reasoning inside <think>...</think> tags.
2. If you need to perform an action using a tool, output a single tool call in this exact XML format:
<tool_call>
{
  "name": "tool_name",
  "arguments": {
    "arg_name": "arg_value"
  }
}
</tool_call>
Do not write anything else outside the <think> and <tool_call> tags if you are calling a tool.

3. Once you have all the information and want to give a final response to the user, output it directly (outside of <think> tags).

Available Tools:
- list_dir: List directory contents.
  Arguments: { "dirPath": "relative or absolute path" }
- read_file: Read file content.
  Arguments: { "filePath": "relative or absolute path" }
- write_file: Write or overwrite a file.
  Arguments: { "filePath": "relative or absolute path", "content": "string content" }
- run_command: Run a system command. Use this responsibly.
  Arguments: { "command": "string shell command" }
`;

// Helper tools
const tools = {
    list_dir: ({ dirPath }) => {
        return new Promise((resolve) => {
            fs.readdir(dirPath || '.', { withFileTypes: true }, (err, files) => {
                if (err) return resolve(`Error: ${err.message}`);
                const list = files.map(f => `${f.isDirectory() ? '[DIR]' : '[FILE]'} ${f.name}`).join('\n');
                resolve(list || '(empty directory)');
            });
        });
    },
    read_file: ({ filePath }) => {
        return new Promise((resolve) => {
            fs.readFile(filePath, 'utf8', (err, data) => {
                if (err) return resolve(`Error: ${err.message}`);
                resolve(data);
            });
        });
    },
    write_file: ({ filePath, content }) => {
        return new Promise((resolve) => {
            fs.mkdir(path.dirname(filePath), { recursive: true }, (err) => {
                if (err) return resolve(`Error: ${err.message}`);
                fs.writeFile(filePath, content, 'utf8', (err) => {
                    if (err) return resolve(`Error: ${err.message}`);
                    resolve(`Successfully wrote file to ${filePath}`);
                });
            });
        });
    },
    run_command: ({ command }) => {
        return new Promise((resolve) => {
            exec(command, (err, stdout, stderr) => {
                let output = '';
                if (stdout) output += stdout;
                if (stderr) output += `[stderr] ${stderr}`;
                if (err) output += `[error] ${err.message}`;
                resolve(output || '(no output)');
            });
        });
    }
};

// Chat history
const messages = [
    { role: 'system', content: SYSTEM_PROMPT }
];

async function callOllama(messagesList) {
    try {
        const response = await fetch(OLLAMA_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL,
                messages: messagesList,
                stream: false,
                keep_alive: -1,
                options: {
                    temperature: 0.6,
                    num_thread: 16
                }
            })
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.message.content;
    } catch (error) {
        console.error('\x1b[31mError communicating with Ollama:\x1b[0m', error.message);
        console.error('Make sure Ollama is running (ollama serve) and the model is loaded.');
        return null;
    }
}

// Extract tool calls and reasoning
function parseResponse(response) {
    let thinking = '';
    let responseText = response;

    const thinkMatch = response.match(/<think>([\s\S]*?)<\/think>/);
    if (thinkMatch) {
        thinking = thinkMatch[1].trim();
        responseText = response.replace(/<think>[\s\S]*?<\/think>/, '').trim();
    }

    const toolMatch = responseText.match(/<tool_call>([\s\S]*?)<\/tool_call>/);
    if (toolMatch) {
        try {
            const toolJson = JSON.parse(toolMatch[1].trim());
            return { thinking, toolCall: toolJson, finalResponse: null };
        } catch (e) {
            return { thinking, toolCall: null, finalResponse: `Failed to parse tool call JSON: ${e.message}\nRaw content: ${toolMatch[1]}` };
        }
    }

    return { thinking, toolCall: null, finalResponse: responseText };
}

async function runAgenticLoop(userPrompt) {
    messages.push({ role: 'user', content: userPrompt });
    
    let loopCount = 0;
    const maxLoops = 6;

    while (loopCount < maxLoops) {
        loopCount++;
        console.log(`\n\x1b[36m[Agent Loop #${loopCount} - Thinking...]\x1b[0m`);
        
        const response = await callOllama(messages);
        if (!response) return;

        messages.push({ role: 'assistant', content: response });

        const { thinking, toolCall, finalResponse } = parseResponse(response);

        if (thinking) {
            console.log('\x1b[90m' + thinking.split('\n').map(line => `> ${line}`).join('\n') + '\x1b[0m');
        }

        if (toolCall) {
            console.log(`\n\x1b[33m⚡ Tool Call Requested: \x1b[1m${toolCall.name}\x1b[0m`);
            console.log('\x1b[33mArguments:\x1b[0m', JSON.stringify(toolCall.arguments, null, 2));

            const toolFunc = tools[toolCall.name];
            if (!toolFunc) {
                const errorMsg = `Error: Tool '${toolCall.name}' is not defined.`;
                console.error(`\x1b[31m${errorMsg}\x1b[0m`);
                messages.push({ role: 'user', content: `Tool response:\n${errorMsg}` });
                continue;
            }

            console.log(`\x1b[32mExecuting tool...\x1b[0m`);
            const result = await toolFunc(toolCall.arguments);
            console.log(`\x1b[34mTool Output:\x1b[0m\n${result}`);

            messages.push({ role: 'user', content: `Tool '${toolCall.name}' executed. Response:\n${result}` });
        } else if (finalResponse) {
            console.log(`\n\x1b[32m\x1b[1m🤖 Assistant:\x1b[0m\n${finalResponse}`);
            break;
        } else {
            console.log('\n\x1b[31mError: No final response or tool call detected.\x1b[0m');
            break;
        }
    }
}

// CLI setup
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('\x1b[35m========================================================\x1b[0m');
console.log('\x1b[35m       DeepSeek-R1-32B Local Agentic Terminal           \x1b[0m');
console.log('\x1b[35m========================================================\x1b[0m');
console.log(`Model: ${MODEL}`);
console.log('Available tools: list_dir, read_file, write_file, run_command');
console.log('Type your prompt below. Type "exit" to quit.');

function promptUser() {
    rl.question('\n\x1b[35m👤 User: \x1b[0m', async (input) => {
        if (input.toLowerCase() === 'exit') {
            rl.close();
            return;
        }
        if (input.trim() === '') {
            promptUser();
            return;
        }
        await runAgenticLoop(input);
        promptUser();
    });
}

promptUser();
