# SSL Strip Demonstration Lab

This repository contains the source code for a 3-Phase Node.js environment designed to demonstrate the mechanics of an SSL Strip attack (via MITM) and the protective power of HTTP Strict Transport Security (HSTS).

## Prerequisites
- Node.js (v18+ recommended)
- `npm`

## Installation & Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Generate the PKI Certificate Chain**
   For Phase 3 (HSTS defense) to function correctly in strict modern browsers like Firefox, the server requires a properly signed 2-Tier certificate chain (Root CA + signed Server cert). 
   
   **You MUST run this script before starting the server:**
   ```bash
   node generate_pki.js
   ```
   *This will generate `rootCA.crt`, `rootCA.key`, `server.crt`, and `server.key` inside your repository. (These files are ignored by git for security purposes).*

## Running the Lab

The lab has three distinct phases controlled by an environment variable.

### Phase 1: Pure HTTP
Runs a basic, unencrypted HTTP server on port 80. Vulnerable to direct packet sniffing.
```bash
# Windows (PowerShell)
$env:PHASE="1"; node server.js

# Linux/Mac
PHASE=1 node server.js
```

### Phase 2: HTTPS Redirect (Vulnerable)
Runs on ports 80 and 443. Port 80 redirects to 443. Vulnerable to SSL Stripping attacks (e.g., Bettercap) because there is no HSTS enforced.
```bash
# Windows (PowerShell)
$env:PHASE="2"; node server.js

# Linux/Mac
PHASE=2 node server.js
```

### Phase 3: HTTPS Redirect with HSTS (Protected)
Same as Phase 2, but enforces `Strict-Transport-Security`. Once the victim's browser caches the HSTS rule, SSL Strip attacks are mathematically defeated.
```bash
# Windows (PowerShell)
$env:PHASE="3"; node server.js

# Linux/Mac
PHASE=3 node server.js
```
