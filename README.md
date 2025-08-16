# Learning MCP and Grafana MCP

This project helps you understand the Model Context Protocol (MCP) and Grafana integration.

## What is Model Context Protocol (MCP)?

Model Context Protocol (MCP) is an open protocol specification for AI/ML model interactions. It provides:

1. A standardized way for applications to communicate with AI models
2. A common interface for model providers 
3. Protocols for requesting model predictions and receiving responses
4. Management of context and state during conversations with AI models

## Grafana MCP Integration

Grafana MCP is an implementation of the Model Context Protocol within the Grafana ecosystem. The integration:

- Allows monitoring and visualization of container metrics using Grafana
- Enables AI capabilities within Docker's development environment
- Facilitates building and deploying AI applications with containerization

## Docker Desktop and Grafana MCP

Docker Desktop includes Grafana MCP as part of its extensions and AI capabilities, which enables:

1. Monitoring container performance metrics through Grafana visualizations
2. Using AI features within Docker's environment through the MCP standard
3. Simplifying the process of building and deploying containerized AI applications

## Project Structure

This project demonstrates a basic MCP server that exposes:

1. **Resources** - Data that can be read by clients
   - Metrics data (CPU, memory, disk, network)
   - Dashboard configurations

2. **Tools** - Functions that can be called
   - Query specific metrics
   - Refresh metrics data

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Docker Desktop (if you want to test with Docker's Grafana integration)

### Installation

1. Clone this repository
2. Install dependencies:
   ```
   npm install
   ```
3. Build the TypeScript code:
   ```
   npm run build
   ```
4. Run the server:
   ```
   npm start
   ```

## Testing with Claude for Desktop

You can test this MCP server with Claude for Desktop:

1. Install [Claude for Desktop](https://claude.ai/download)
2. Create or edit the Claude config file:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%AppData%\Claude\claude_desktop_config.json`
3. Add the MCP server configuration:
   ```json
   {
     "mcpServers": {
       "grafana-metrics": {
         "command": "node",
         "args": ["<path-to-project>/dist/index.js"]
       }
     }
   }
   ```
4. Restart Claude for Desktop
5. Enable the MCP server in Claude and start interacting with it

## Understanding the Docker Desktop Integration

Docker Desktop integrates Grafana MCP for:

1. **Monitoring**: Visualizing container metrics
2. **Observability**: Tracking application performance
3. **AI Integration**: Providing context from containerized applications to AI models

This helps developers better understand their containerized applications and leverage AI capabilities within their development workflow.

## Resources

- [MCP Documentation](https://modelcontextprotocol.io/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Docker Desktop Documentation](https://docs.docker.com/desktop/)
