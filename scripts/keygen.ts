import * as kaspa from 'kaspa-wasm';

const network = process.argv[2] || process.env.KASPA_NETWORK || 'testnet-10';
const pk = new kaspa.PrivateKey(kaspa.Keypair.random().privateKey);
console.log(`KASPA_PRIVATE_KEY=${pk.toString()}`);
console.log(`Adresse (${network}) : ${pk.toKeypair().toAddress(network).toString()}`);
console.log('→ Colle la clé dans .env, puis envoie des KAS testnet à cette adresse (faucet / mentors).');
