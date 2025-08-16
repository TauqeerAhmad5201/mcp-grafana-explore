// This file contains a simple HTTP-based MCP server that can be used for remote connections
import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
// Sample metrics data that our MCP server will provide
const sampleMetrics = {
    cpu: {
        usage: () => Math.random() * 100,
        temperature: () => 40 + Math.random() * 30,
        cores: 8
    },
    memory: {
        total: 16384, // MB
        used: () => Math.random() * 16384,
        free: () => Math.random() * 16384
    },
    disk: {
        total: 512000, // MB
        used: () => Math.random() * 512000,
        free: () => Math.random() * 512000
    },
    network: {
        bytesIn: () => Math.random() * 10000,
        bytesOut: () => Math.random() * 5000,
        connections: () => Math.floor(Math.random() * 100)
    }
};
// Create our MCP server
function createServer() {
    const server = new McpServer({
        name: "grafana-metrics-server-http",
        version: "1.0.0"
    });
    // Register a tool to query metrics
    server.registerTool("query-metric", {
        title: "Query Metric",
        description: "Query the current value of a specific metric",
        inputSchema: {
            metricPath: z.string().describe("The path of the metric to query (e.g., 'cpu.usage')")
        }
    }, async ({ metricPath }) => {
        try {
            // Split the metric path (e.g., "cpu.usage") into parts
            const parts = metricPath.split('.');
            if (parts.length !== 2) {
                return {
                    content: [{ type: "text", text: `Invalid metric path: ${metricPath}` }],
                    isError: true
                };
            }
            const [category, metric] = parts;
            // Look up the metric value
            if (!sampleMetrics[category] || !(metric in sampleMetrics[category])) {
                return {
                    content: [{ type: "text", text: `Metric not found: ${metricPath}` }],
                    isError: true
                };
            }
            const metricFn = sampleMetrics[category][metric];
            const metricValue = typeof metricFn === 'function'
                ? metricFn()
                : metricFn;
            return {
                content: [{
                        type: "text",
                        text: JSON.stringify({
                            name: metricPath,
                            value: metricValue,
                            timestamp: new Date().toISOString()
                        }, null, 2)
                    }]
            };
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Error: ${error.message}` }],
                isError: true
            };
        }
    });
    return server;
}
// Set up Express server
const app = express();
app.use(express.json());
// Add static file serving middleware - place this before your routes
app.use('/static', express.static('src'));
// Configure CORS to allow browser-based MCP clients
app.use(cors({
    origin: '*', // In production, restrict this to specific domains
    exposedHeaders: ['Mcp-Session-Id'],
    allowedHeaders: ['Content-Type', 'Mcp-Session-Id']
}));
// Add a specific route for the chat interface
app.get('/chat', (req, res) => {
    res.sendFile('chat.html', { root: './src' });
});
// Store transports by session ID
const transports = {};
// Handle MCP requests
app.post('/mcp', async (req, res) => {
    const sessionId = req.headers['mcp-session-id'];
    let transport;
    // Special handling for mcp.initialize requests for our chat interface
    if (!sessionId && req.body && req.body.type === 'mcp.initialize') {
        console.log('Handling mcp.initialize request from chat interface');
        // Create a new transport with a session ID
        const newSessionId = randomUUID();
        transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => newSessionId,
            onsessioninitialized: (id) => {
                transports[id] = transport;
                console.log(`New session initialized: ${id}`);
            },
            enableDnsRebindingProtection: false,
        });
        // Set up the transport
        const server = createServer();
        await server.connect(transport);
        // Set the session ID in the response header
        res.setHeader('Mcp-Session-Id', newSessionId);
        // Send a response
        return res.json({
            type: 'mcp.initialize.response',
            version: '1.0',
            session_id: newSessionId
        });
    }
    if (sessionId && transports[sessionId]) {
        // Use existing transport for this session
        transport = transports[sessionId];
    }
    else {
        // Create new transport for a new session
        transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => randomUUID(),
            onsessioninitialized: (id) => {
                transports[id] = transport;
                console.log(`New session initialized: ${id}`);
            },
            // DNS rebinding protection for local development
            enableDnsRebindingProtection: false,
        });
        // Clean up when session ends
        transport.onclose = () => {
            if (transport.sessionId) {
                delete transports[transport.sessionId];
                console.log(`Session closed: ${transport.sessionId}`);
            }
        };
        // Create and connect the MCP server to this transport
        const server = createServer();
        await server.connect(transport);
    }
    // Handle the request
    await transport.handleRequest(req, res, req.body);
});
// Handle SSE connections and session termination
const handleSessionRequest = async (req, res) => {
    const sessionId = req.headers['mcp-session-id'];
    if (!sessionId || !transports[sessionId]) {
        res.status(400).send('Invalid or missing session ID');
        return;
    }
    const transport = transports[sessionId];
    await transport.handleRequest(req, res);
};
app.get('/mcp', handleSessionRequest);
app.delete('/mcp', handleSessionRequest);
// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Grafana Metrics MCP HTTP Server listening on port ${PORT}`);
    console.log(`To connect, use the URL: http://localhost:${PORT}/mcp`);
});
