/**
 * This file demonstrates a basic MCP server implementation that serves
 * monitoring metrics and dashboard resources that could be used with Grafana.
 */
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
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
// Create sample dashboards that could be used in Grafana
const sampleDashboards = {
    "system-overview": {
        title: "System Overview Dashboard",
        panels: [
            { title: "CPU Usage", metric: "cpu.usage", type: "gauge" },
            { title: "Memory Usage", metric: "memory.used", type: "graph" },
            { title: "Disk Space", metric: "disk.used", type: "gauge" },
            { title: "Network Traffic", metric: "network.bytesIn", type: "graph" }
        ]
    },
    "network-dashboard": {
        title: "Network Dashboard",
        panels: [
            { title: "Bytes In", metric: "network.bytesIn", type: "graph" },
            { title: "Bytes Out", metric: "network.bytesOut", type: "graph" },
            { title: "Active Connections", metric: "network.connections", type: "stat" }
        ]
    }
};
// Create our MCP server
const server = new McpServer({
    name: "grafana-metrics-server",
    version: "1.0.0"
});
// Register a resource to list available metrics
server.registerResource("metrics-list", "metrics://list", {
    title: "Available Metrics",
    description: "Lists all available metrics that can be queried",
    mimeType: "application/json"
}, async (uri) => {
    // Create a flattened list of all available metrics
    const metricsList = [
        "cpu.usage",
        "cpu.temperature",
        "cpu.cores",
        "memory.total",
        "memory.used",
        "memory.free",
        "disk.total",
        "disk.used",
        "disk.free",
        "network.bytesIn",
        "network.bytesOut",
        "network.connections"
    ];
    return {
        contents: [{
                uri: uri.href,
                text: JSON.stringify(metricsList, null, 2)
            }]
    };
});
// Register a resource for accessing individual metrics
server.registerResource("metric", new ResourceTemplate("metrics://{metricPath}", { list: undefined }), {
    title: "Metric Value",
    description: "Get the current value of a specific metric"
}, async (uri, { metricPath }) => {
    // Split the metric path (e.g., "cpu.usage") into parts
    const metricPathStr = Array.isArray(metricPath) ? metricPath[0] : metricPath;
    const parts = metricPathStr.split('.');
    if (parts.length !== 2) {
        throw new Error(`Invalid metric path: ${metricPathStr}`);
    }
    const [category, metric] = parts;
    // Look up the metric value
    if (!sampleMetrics[category] || !(metric in sampleMetrics[category])) {
        throw new Error(`Metric not found: ${metricPathStr}`);
    }
    const metricFn = sampleMetrics[category][metric];
    const metricValue = typeof metricFn === 'function'
        ? metricFn()
        : metricFn;
    return {
        contents: [{
                uri: uri.href,
                text: JSON.stringify({
                    name: metricPath,
                    value: metricValue,
                    timestamp: new Date().toISOString()
                }, null, 2)
            }]
    };
});
// Register a resource for accessing dashboards
server.registerResource("dashboard", new ResourceTemplate("dashboard://{dashboardId}", { list: undefined }), {
    title: "Dashboard Configuration",
    description: "Get the configuration for a specific dashboard"
}, async (uri, { dashboardId }) => {
    // Convert dashboardId to string and ensure it's a valid key
    const dashboardIdStr = Array.isArray(dashboardId) ? dashboardId[0] : dashboardId;
    // Check if the dashboard exists (using type assertion for dashboard ID)
    if (!sampleDashboards[dashboardIdStr]) {
        throw new Error(`Dashboard not found: ${dashboardIdStr}`);
    }
    return {
        contents: [{
                uri: uri.href,
                text: JSON.stringify(sampleDashboards[dashboardIdStr], null, 2)
            }]
    };
});
// Register a resource to list available dashboards
server.registerResource("dashboards-list", "dashboard://list", {
    title: "Available Dashboards",
    description: "Lists all available dashboards",
    mimeType: "application/json"
}, async (uri) => {
    const dashboardsList = Object.entries(sampleDashboards).map(([id, dashboard]) => ({
        id,
        title: dashboard.title
    }));
    return {
        contents: [{
                uri: uri.href,
                text: JSON.stringify(dashboardsList, null, 2)
            }]
    };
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
        const metricPathStr = Array.isArray(metricPath) ? metricPath[0] : metricPath;
        const parts = metricPathStr.split('.');
        if (parts.length !== 2) {
            return {
                content: [{ type: "text", text: `Invalid metric path: ${metricPathStr}` }],
                isError: true
            };
        }
        const [categoryStr, metricStr] = parts;
        const category = categoryStr;
        // Look up the metric value
        if (!sampleMetrics[category] || !(metricStr in sampleMetrics[category])) {
            return {
                content: [{ type: "text", text: `Metric not found: ${metricPathStr}` }],
                isError: true
            };
        }
        const metricFn = sampleMetrics[category][metricStr];
        const metricValue = typeof metricFn === 'function'
            ? metricFn()
            : metricFn;
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        name: metricPathStr,
                        value: metricValue,
                        timestamp: new Date().toISOString()
                    }, null, 2)
                }]
        };
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
            content: [{ type: "text", text: `Error: ${errorMessage}` }],
            isError: true
        };
    }
});
// Register a tool to refresh metrics data
server.registerTool("refresh-metrics", {
    title: "Refresh Metrics",
    description: "Force a refresh of all metrics data",
    inputSchema: {}
}, async () => {
    // In a real implementation, this might trigger a data collection cycle
    // Here we just return a success message
    return {
        content: [{
                type: "text",
                text: `All metrics refreshed at ${new Date().toISOString()}`
            }]
    };
});
// Start the MCP server with stdio transport
async function main() {
    try {
        console.error("Starting Grafana Metrics MCP server...");
        const transport = new StdioServerTransport();
        await server.connect(transport);
        console.error("MCP server connected and ready");
    }
    catch (error) {
        console.error("Error starting MCP server:", error);
        process.exit(1);
    }
}
// Run the server
main();
