# GitHub-Compare

A Node.js script to compare your GitHub followers and following lists. It generates reports showing:

-   Users you follow who don't follow you back
-   Users who follow you but you don't follow back
-   Mutual followers (users you follow and who follow you)
-   CSV and TXT exports for further analysis

## Features

-   Fetches all followers and following for a specified GitHub user
-   Outputs:
    -   `id_comparison.json`: Full comparison report (mutual, followers-only, following-only)
    -   `mutual_ids.txt`: List of mutual followers
    -   `followers_only_ids.txt`: Users who follow you but you don't follow back
    -   `following_only_ids.txt`: Users you follow but who don't follow you back
    -   `followers.csv` and `following.csv`: Raw data exports

## Requirements

-   Node.js 18 or higher
-   A GitHub personal access token (set as `GITHUB_TOKEN` environment variable)

## Usage

1. **Install dependencies** (if any are required):

    ```sh
    npm install
    ```

2. **Set your GitHub token**:

    ```sh
    export GITHUB_TOKEN=ghp_xxxYourTokenHerexxx
    ```

3. **Run the script**:

    ```sh
    node index.js --user=your-github-username
    ```

    If `--user` is not provided, it defaults to `mgraphic`.

4. **Check the output files** in the project directory.

## Output Files

-   `id_comparison.json`: JSON report with counts and lists of mutual, followers-only, and following-only users.
-   `mutual_ids.txt`: One per line, format: `username (id): https://github.com/username`
-   `followers_only_ids.txt`: Users who follow you but you don't follow back.
-   `following_only_ids.txt`: Users you follow but who don't follow you back.
-   `followers.csv` / `following.csv`: Raw user data from GitHub API.

## Example

After running the script, you'll see a summary like:

```
=== Comparison Summary (IDs) ===
Followers:       162
Following:       215
Mutual:          159
Followers only:  3
Following only:  56
```

## Notes

-   The script uses the GitHub API and may be subject to rate limits.
-   Your GitHub token must have permission to read user data.

## License

MIT License
