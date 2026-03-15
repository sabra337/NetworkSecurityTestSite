const forge = require('node-forge');
const fs = require('fs');
const path = require('path');

console.log('Generating Root CA key pair...');
const rootKeys = forge.pki.rsa.generateKeyPair(2048);
console.log('Creating Root CA certificate...');
const rootCert = forge.pki.createCertificate();
rootCert.publicKey = rootKeys.publicKey;
rootCert.serialNumber = '01';
rootCert.validity.notBefore = new Date();
rootCert.validity.notAfter = new Date();
rootCert.validity.notAfter.setFullYear(rootCert.validity.notBefore.getFullYear() + 1);

const rootAttrs = [{ name: 'commonName', value: 'Secure Vault Root CA' }];
rootCert.setSubject(rootAttrs);
rootCert.setIssuer(rootAttrs); // Self-signed

// CRITICAL: basicConstraints CA: true
rootCert.setExtensions([
    { name: 'basicConstraints', cA: true, pathLenConstraint: 0 },
    { name: 'keyUsage', keyCertSign: true, cRLSign: true }
]);

console.log('Signing Root CA with its own private key...');
rootCert.sign(rootKeys.privateKey, forge.md.sha256.create());

console.log('Generating Server key pair...');
const serverKeys = forge.pki.rsa.generateKeyPair(2048);
console.log('Creating Server certificate...');
const serverCert = forge.pki.createCertificate();
serverCert.publicKey = serverKeys.publicKey;
serverCert.serialNumber = '02';
serverCert.validity.notBefore = new Date();
serverCert.validity.notAfter = new Date();
serverCert.validity.notAfter.setFullYear(serverCert.validity.notBefore.getFullYear() + 1);

const serverAttrs = [{ name: 'commonName', value: 'secure-vault.test' }];
serverCert.setSubject(serverAttrs);
serverCert.setIssuer(rootCert.subject.attributes);

// Extensions for end-entity certificate
serverCert.setExtensions([
    { name: 'basicConstraints', cA: false },
    { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
    { name: 'extKeyUsage', serverAuth: true },
    {
        name: 'subjectAltName',
        altNames: [
            { type: 2, value: 'secure-vault.test' },
            { type: 2, value: 'localhost' },
            { type: 7, ip: '192.168.1.8' },
            { type: 7, ip: '127.0.0.1' },
            { type: 7, ip: '10.0.2.2' }
        ]
    }
]);

console.log('Signing Server certificate using Root CA private key...');
serverCert.sign(rootKeys.privateKey, forge.md.sha256.create());

// Write to files
const writePem = (filename, pem) => fs.writeFileSync(path.join(__dirname, filename), pem);

console.log('Writing files to disk...');
writePem('rootCA.crt', forge.pki.certificateToPem(rootCert));
writePem('rootCA.key', forge.pki.privateKeyToPem(rootKeys.privateKey));
writePem('public/rootCA.crt', forge.pki.certificateToPem(rootCert));

writePem('server.crt', forge.pki.certificateToPem(serverCert));
writePem('server.key', forge.pki.privateKeyToPem(serverKeys.privateKey));

console.log('Done! 2-Tier PKI Generated successfully.');
