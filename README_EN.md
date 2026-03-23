# Patient Complaint Signal Amplifier

Using LLM to automatically extract original intents from patient complaint text and generate executable improvement lists to help hospitals improve complaint handling efficiency and service quality.

---

## Core Features

- **Intelligent Intent Extraction**: Use Anthropic/OpenAI LLM to automatically analyze complaint text and identify patients' true诉求
- **Multi-format Support**: Support CSV, Excel file input, as well as API calls and interactive text input
- **Privacy Protection**: Automatically identify and anonymize patient privacy information (phone number, ID, name, address, etc.)
- **Executable Improvement List**: Extract actionable service improvement items from complaints
- **Classification Statistics**: Automatically classify and statistics by problem type (attitude/waiting/effect/charging, etc.)
- **Multiple Output Formats**: Support Markdown, JSON, HTML, PDF output formats
- **CLI + Web API + Web UI**: Provide multiple usage methods including command line, HTTP API, and Web interface

---

## Quick Start

### Installation

```bash
cd patient-complaint-signal-amplifier
npm install
```

### Configure API Key

Copy `.env.example` to create `.env` file:

```bash
cp .env.example .env
```

Edit the `.env` file and fill in your API Key:

```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
# or
OPENAI_API_KEY=your_openai_api_key_here
```

### Try it out

```bash
# Quick test using sample data
npx cli.js --input data/complaint_sample.csv --format csv --output results.md

# View help
npx cli.js --help
```

### Usage

#### 1. Command Line Mode

```bash
# Process CSV file
npx cli.js --input data/complaints.csv --format csv --output results.md

# Process Excel file
npx cli.js --input data/complaints.xlsx --format excel --output results.json

# Interactive input for single complaint
npx cli.js --interactive
```

#### 2. Web API Service

```bash
# Start API service
npx server.js --port 3000

# API endpoints
POST /analyze       # Single complaint analysis
POST /analyze-batch # Batch analysis
GET  /health        # Health check
```

#### 3. Web Interface

```bash
# Start Web service (requires Express to be installed first)
npx express-server.js --port 8080

# Open http://localhost:8080 in browser
```

---

## Data Format

### Input Format

CSV file format (first row is header):

```csv
id,content,timestamp,source
1,"Long queue time for registration, waited for 1 hour",2025-01-15 09:30:00,Online appointment
2,"Doctor's attitude is bad, no patience to answer questions",2025-01-15 10:15:00,Outpatient site
```

Field description:
- `id`: Unique complaint identifier
- `content`: Complaint content (required)
- `timestamp`: Complaint time (optional)
- `source`: Complaint source (optional)

### Output Format

Output includes the following content:
- Original complaint content
- Extracted true intent
- Service touchpoint analysis
- Problem type classification
- Executable improvement items
- Improvement priority score

---

## Configuration

For detailed configuration instructions, please refer to `docs/CONFIG.md`

Main configuration items:
- LLM model selection (claude-3-5-sonnet, gpt-4, etc.)
- temperature (0-1, default 0.3)
- max_tokens (default 2048)
- Custom Prompt keywords
- Classification rule configuration

---

## API Documentation

For detailed API documentation, please refer to `docs/API.md`

---

## Project Structure

```
patient-complaint-signal-amplifier/
├── bin/
│   └── cli.js              # CLI entry point
├── lib/
│   ├── loader.js           # Data loading module
│   ├── anonymizer.js       # Data anonymization module
│   ├── analyzer.js         # LLM analysis engine
│   ├── transformer.js      # Intent transformation module
│   ├── reporter.js         # Report generation module
│   └── logger.js           # Logging module
├── api/
│   └── index.js            # Web API service
├── web/
│   └── index.html          # Web UI
├── config/
│   ├── default.js          # Default configuration
│   └── prompt.js           # Prompt configuration
├── data/
│   └── complaint_sample.csv # Sample complaint data
├── docs/
│   ├── README.md           # Usage documentation
│   ├── API.md              # API documentation
│   └── CONFIG.md           # Configuration instructions
├── __tests__/
│   └── *.test.js           # Unit tests
├── .env.example            # Environment variable example
├── .gitignore
├── package.json
└── README.md
```

---

## Example Output

```
=== Complaint Analysis Report ===

Complaint ID: 1
Original Content: Long queue time for registration, waited for 1 hour

[Intent Extraction]
True Intent: Reduce registration queue waiting time

[Service Touchpoint]
Touchpoint: Registration process
Problem Point: Queue waiting time is too long

[Problem Classification]
Main Type: Waiting issue

[Executable Improvement Items]
1. Increase self-service registration machine count
2. Promote online appointment registration
3. Optimize on-site guide guidance

[Priority Score]
Impact Scope: High
Solution Difficulty: Medium
Priority: 8/10
```

---

## Support Author

If you find this project helpful, welcome to support with a reward!
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Coin Type | Address |
|-----------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |

---

## License

MIT License