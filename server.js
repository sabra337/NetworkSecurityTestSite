const express = require('express');
const path = require('path');
const http = require('http');
const https = require('https');
const fs = require('fs');

const app = express();
const PORT_HTTP = 80;
const PORT_HTTPS = 443;

// Parse URL-encoded bodies (form data)
app.use(express.urlencoded({ extended: true }));

// Determine the phase
// 1 = Pure HTTP
// 2 = HTTP to HTTPS redirect, NO HSTS
// 3 = HTTP to HTTPS redirect, WITH HSTS
const PHASE = parseInt(process.env.PHASE) || 1;

// Phase 3: Enforce Strict-Transport-Security (HSTS)
if (PHASE === 3) {
    app.use((req, res, next) => {
        // max-age is 1 year
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        next();
    });
}

// Serve static assets
app.use(express.static(path.join(__dirname, 'public')));

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Login POST Handler
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    console.log('\n[!] -------- NEW INTERCEPTABLE POST REQUEST -------- [!]');
    console.log(`[+] Captured Username: ${username}`);
    console.log(`[+] Captured Password: ${password}`);
    console.log('[!] ------------------------------------------------ [!]\n');

    // Send a mockup response
    res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Verification Sequence</title>
            <link rel="stylesheet" href="style.css">
        </head>
        <body class="flex-center">
            <div class="glass-panel text-center">
                <h1 style="color: var(--accent-green); margin-bottom: 20px; font-family: var(--font-mono); text-transform: uppercase;">>> Auth Accepted <<</h1>
                <p style="color: var(--text-primary); margin-bottom: 15px;">Payload injected into Node.js stream.</p>
                <div style="background: rgba(0,0,0,0.5); padding: 15px; border: 1px dotted var(--accent-red); margin-bottom: 30px; text-align: left; font-size: 11px;">
                    <span style="color: var(--text-secondary);">root@observer:~$</span> tail -f output.log<br>
                    <span style="color: var(--accent-green);">[*] Credential block captured.</span>
                </div>
                <button type="button" class="btn" onclick="window.location.href='/'">Initialize Reset</button>
            </div>
        </body>
        </html>
    `);
});

// --- Server Setup based on Phase ---

if (PHASE === 1) {
    // Phase 1: Just HTTP
    http.createServer(app).listen(PORT_HTTP, () => {
        console.log(`\n=================================================`);
        console.log(`Mock Server running on http://localhost`);
        console.log(` [VULNERABLE] Phase 1 Active: Running plain HTTP.`);
        console.log(`=================================================\n`);
    });
} else {
    // Phases 2 & 3: HTTP Redirects to HTTPS
    
    // HTTP Server for redirect
    const httpRedirectApp = express();
    httpRedirectApp.use((req, res) => {
        const httpsUrl = `https://${req.hostname}${req.url}`;
        res.redirect(301, httpsUrl);
    });

    http.createServer(httpRedirectApp).listen(PORT_HTTP, () => {
        console.log(`\n=================================================`);
        console.log(`HTTP Server running on http://localhost (Redirecting to HTTPS)`);
    });

    let sslOptions = {};
    try {
        sslOptions = {
            key: fs.readFileSync(path.join(__dirname, 'server.key')),
            cert: fs.readFileSync(path.join(__dirname, 'server.crt'))
        };
    } catch (e) {
        console.error('Failed to load SSL certificates! Please ensure server.crt and server.key exist.');
        process.exit(1);
    }

    // HTTPS Server serves the actual app
    https.createServer(sslOptions, app).listen(PORT_HTTPS, () => {
        console.log(`HTTPS Server running on https://localhost`);
        if (PHASE === 2) {
            console.log(` [VULNERABLE] Phase 2 Active: HTTPS Redirect NO HSTS.`);
        } else if (PHASE === 3) {
            console.log(`  [PROTECTED] Phase 3 Active: HTTPS Redirect WITH HSTS.`);
        }
        console.log(`=================================================\n`);
    });
}
