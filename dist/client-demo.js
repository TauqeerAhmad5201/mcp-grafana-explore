// This file demonstrates a client for connecting to MCP servers
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
async function main() {
    try {
        // Define the transport - this connects to an MCP server process via stdio
        console.log("Connecting to MCP server...");
        const transport = new StdioClientTransport({
            command: 'node',
            args: ['dist/index.js'] // Path to the compiled server
        });
        // Create the MCP client
        const client = new Client({
            name: 'mcp-grafana-client',
            version: '1.0.0'
        });
        // Connect to the server
        await client.connect(transport);
        console.log("Connected to MCP server!");
        // List the available resources
        console.log("\nAvailable Resources:");
        const resources = await client.listResources();
        for (const resource of resources.resources) {
            console.log(`- ${resource.name}: ${resource.description}`);
        }
        // List the available tools
        console.log("\nAvailable Tools:");
        const tools = await client.listTools();
        for (const tool of tools.tools) {
            console.log(`- ${tool.name}: ${tool.description}`);
        }
        // Read the available metrics
        console.log("\nAvailable Metrics:");
        const metricsResource = await client.readResource({ uri: "metrics://list" });
        console.log(metricsResource.contents[0].text);
        // Read a specific metric - CPU usage
        console.log("\nCurrent CPU Usage:");
        const cpuUsageResult = await client.callTool({
            name: 'query-metric',
            arguments: {
                metricPath: 'cpu.usage'
            }
        });
        if (cpuUsageResult.content && Array.isArray(cpuUsageResult.content) && cpuUsageResult.content[0] && typeof cpuUsageResult.content[0].text === 'string') {
            console.log(cpuUsageResult.content[0].text);
        }
        else {
            console.log("Could not retrieve CPU usage data");
        }
        // Read available dashboards
        console.log("\nAvailable Dashboards:");
        const dashboardsResource = await client.readResource({ uri: "dashboard://list" });
        console.log(dashboardsResource.contents[0].text);
        // Read a specific dashboard
        console.log("\nSystem Overview Dashboard:");
        const dashboardResource = await client.readResource({ uri: "dashboard://system-overview" });
        console.log(dashboardResource.contents[0].text);
        console.log("\nDemo completed successfully!");
    }
    catch (error) {
        console.error("Error:", error);
    }
}
main().catch(console.error);
