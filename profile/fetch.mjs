// Reads public GitHub data and saves it to profile/data/github.json.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'profile/config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN não definido: mantendo os dados existentes (ou dados de exemplo).');
  process.exit(0);
}
const query = `query($login:String!){user(login:$login){name followers{totalCount}
  repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100){totalCount nodes{name stargazerCount languages(first:10){edges{size node{name color}}}}}
  pullRequests{totalCount} issues{totalCount}
  contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login: cfg.username } }),
});
const json = await res.json();
if (!res.ok || json.errors) {
  console.error('Falha ao buscar dados do GitHub:', JSON.stringify(json.errors || json));
  process.exit(1);
}
fs.mkdirSync(path.join(root, 'profile/data'), { recursive: true });
fs.writeFileSync(path.join(root, 'profile/data/github.json'), JSON.stringify(json));
console.log('Dados salvos.');
