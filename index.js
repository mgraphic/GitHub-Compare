// github-compare.js
// Node 18+ required (for built-in fetch)

const fs = require('fs/promises');

const DEFAULT_USER = 'mgraphic';
const BASE = 'https://api.github.com';
const PER_PAGE = 100;

const token = process.env.GITHUB_TOKEN;
if (!token) {
    console.error(
        'ERROR: Please set GITHUB_TOKEN env var. e.g. export GITHUB_TOKEN=ghp_xxx'
    );
    process.exit(1);
}

const args = process.argv.slice(2);
const userArg = args.find((a) => a.startsWith('--user='));
const username = userArg ? userArg.split('=')[1] : DEFAULT_USER;

const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'github-follow-compare-script',
};

// --- Helpers ---
function parseLinkHeader(linkHeader) {
    if (!linkHeader) return {};
    const links = {};
    linkHeader.split(',').forEach((part) => {
        const section = part.split(';');
        if (section.length !== 2) return;
        const url = section[0].trim().replace(/^<|>$/g, '');
        const name = section[1].trim().replace(/rel="(.*)"/, '$1');
        links[name] = url;
    });
    return links;
}

async function getAllPaged(url) {
    let results = [];
    let nextUrl = url;

    while (nextUrl) {
        const res = await fetch(nextUrl, { headers });
        if (!res.ok) throw new Error(`Failed: ${res.status} ${res.statusText}`);
        const page = await res.json();
        results = results.concat(page);

        const links = parseLinkHeader(res.headers.get('Link'));
        nextUrl = links.next || null;
    }

    return results;
}

function toCSV(rows, filePath) {
    if (!rows.length) return;
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const header = keys.join(',');
    const lines = rows.map((r) =>
        keys.map((k) => JSON.stringify(r[k] ?? '')).join(',')
    );
    const csv = [header, ...lines].join('\n');
    return fs.writeFile(filePath, csv, 'utf-8');
}

async function main() {
    const followersUrl = `${BASE}/users/${encodeURIComponent(
        username
    )}/followers?per_page=${PER_PAGE}&page=1`;
    const followingUrl = `${BASE}/users/${encodeURIComponent(
        username
    )}/following?per_page=${PER_PAGE}&page=1`;

    console.log(`Fetching followers for "${username}"...`);
    const followers = await getAllPaged(followersUrl);
    console.log(`  Followers fetched: ${followers.length}`);

    console.log(`Fetching following for "${username}"...`);
    const following = await getAllPaged(followingUrl);
    console.log(`  Following fetched: ${following.length}`);

    // Save raw CSVs
    await toCSV(followers, 'followers.csv');
    await toCSV(following, 'following.csv');
    console.log('Saved followers.csv and following.csv');

    // Build sets of IDs
    const followerIDs = new Map(followers.map((u) => [u.id, u]));
    const followingIDs = new Map(following.map((u) => [u.id, u]));

    const mutualIDs = [...followerIDs.entries()]
        .filter(([id]) => followingIDs.has(id))
        .map(([, user]) => `${user.login} (${user.id}): ${user.html_url}`)
        .sort();

    const followersOnlyIDs = [...followerIDs.entries()]
        .filter(([id]) => !followingIDs.has(id))
        .map(([, user]) => `${user.login} (${user.id}): ${user.html_url}`)
        .sort();

    const followingOnlyIDs = [...followingIDs.entries()]
        .filter(([id]) => !followerIDs.has(id))
        .map(([, user]) => `${user.login} (${user.id}): ${user.html_url}`)
        .sort();

    const report = {
        user: username,
        counts: {
            followers: followers.length,
            following: following.length,
            mutual: mutualIDs.length,
            followers_only: followersOnlyIDs.length,
            following_only: followingOnlyIDs.length,
        },
        ids: {
            mutual_ids: mutualIDs,
            followers_only_ids: followersOnlyIDs,
            following_only_ids: followingOnlyIDs,
        },
    };

    await fs.writeFile(
        'id_comparison.json',
        JSON.stringify(report, null, 2),
        'utf-8'
    );
    await fs.writeFile('mutual_ids.txt', mutualIDs.join('\n') + '\n', 'utf-8');
    await fs.writeFile(
        'followers_only_ids.txt',
        followersOnlyIDs.join('\n') + '\n',
        'utf-8'
    );
    await fs.writeFile(
        'following_only_ids.txt',
        followingOnlyIDs.join('\n') + '\n',
        'utf-8'
    );

    console.log('\n=== Comparison Summary (IDs) ===');
    console.log(`Followers:       ${report.counts.followers}`);
    console.log(`Following:       ${report.counts.following}`);
    console.log(`Mutual:          ${report.counts.mutual}`);
    console.log(`Followers only:  ${report.counts.followers_only}`);
    console.log(`Following only:  ${report.counts.following_only}`);
    console.log(
        '\nWrote: id_comparison.json, followers.csv, following.csv, and TXT lists'
    );
}

main().catch((err) => {
    console.error('FAILED:', err);
    process.exit(1);
});
