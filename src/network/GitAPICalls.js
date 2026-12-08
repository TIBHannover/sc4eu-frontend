import { Octokit } from '@octokit/rest';

const Buffer = require('buffer/').Buffer;

// Revalidate GitHub API responses carried with `Cache-Control: max-age=60`
const revalidatingFetch = (url, options) => fetch(url, { ...options, cache: 'no-cache' });

const octokit = new Octokit({
    auth: process.env.REACT_APP_GITHUB_TOKEN2,
    request: { fetch: revalidatingFetch }
});

const shaCache = new Map();

const conflictError = message => Object.assign(new Error(message), { status: 409 });

const getUserFromUrl = GitHubAPIUrl => {
    const url = new URL(GitHubAPIUrl);
    return url.pathname.split('/')[1];
};

const getRepoFromUrl = GitHubAPIUrl => {
    const url = new URL(GitHubAPIUrl);
    return url.pathname.split('/')[2];
};

const getBranchFromUrl = GitHubAPIUrl => {
    return new URL(GitHubAPIUrl).pathname.split('/')[3];
};

const getFilePath = GitHubAPIUrl => {
    const url = new URL(GitHubAPIUrl);
    let repoPath;
    if (GitHubAPIUrl.includes('raw.githubusercontent')) {
        repoPath = url.pathname
            .split('/')
            .splice(4)
            .join('/');
    } else {
        repoPath = url.pathname
            .split('/')
            .splice(5)
            .join('/');
    }
    return repoPath;
};

export const getFileDataFromGitHub = async GitHubAPIUrl => {
    const owner = getUserFromUrl(GitHubAPIUrl);
    const repo = getRepoFromUrl(GitHubAPIUrl); // the name of the repository
    const path = getFilePath(GitHubAPIUrl); // the path of the file to fetch
    const ref = getBranchFromUrl(GitHubAPIUrl);

    const { data } = await octokit.repos.getContent({
        owner,
        repo,
        path,
        ...(ref && { ref })
    });
    shaCache.set(GitHubAPIUrl, data.sha);
    return data;
};

export const saveNewContent = async (GitHubAPIUrl, newData, commitMessage) => {
    const owner = getUserFromUrl(GitHubAPIUrl);
    const repo = getRepoFromUrl(GitHubAPIUrl); // the name of the repository
    const path = getFilePath(GitHubAPIUrl); // the path of the file to fetch
    const branch = getBranchFromUrl(GitHubAPIUrl);

    const user_info = {
        name: `tib-ts`,
        email: 'terminology-service@tib.eu'
    };

    const newContent = Buffer.from(newData).toString('base64');

    let sha;
    if (shaCache.has(GitHubAPIUrl)) {
        sha = shaCache.get(GitHubAPIUrl);
    } else {
        const result = await getFileDataFromGitHub(GitHubAPIUrl);
        sha = result.sha;
    }

    try {
        // update the file content on GitHub
        const response = await octokit.rest.repos.createOrUpdateFileContents({
            owner,
            repo,
            path,
            ...(branch && { branch }),
            message: commitMessage, // the commit message
            content: newContent, // the new content
            sha: sha,
            committer: { ...user_info },
            author: { ...user_info }
        });
        shaCache.set(GitHubAPIUrl, response.data.content?.sha);
        return response.data;
    } catch (e) {
        if (e.status === 409) {
            shaCache.delete(GitHubAPIUrl);
            const freshFileData = await getFileDataFromGitHub(GitHubAPIUrl);
            shaCache.set(GitHubAPIUrl, freshFileData.sha);
            e.remoteContent = Buffer.from(freshFileData.content, 'base64').toString('utf8');
            e.remoteSha = freshFileData.sha;
        }
        throw e;
    }
};

/**
 * Writes several files of the same repository and branch in ONE commit (GraphQL `createCommitOnBranch`).
 * Like `saveNewContent`, a file read before (its sha is cached) is only overwritten if nobody changed it
 * in the meantime; otherwise an error with `status: 409` is thrown.
 * The commit author is the owner of the token REACT_APP_GITHUB_TOKEN2.
 *
 * @param {Array<{url: string, content: string}>} files - GitHub (raw) URL of each file and its new content
 * @param {string} commitMessage
 */
export const saveMultipleFiles = async (files, commitMessage) => {
    const owner = getUserFromUrl(files[0].url);
    const repo = getRepoFromUrl(files[0].url);
    const branch = getBranchFromUrl(files[0].url);
    if (!branch || files.some(({ url }) => getUserFromUrl(url) !== owner || getRepoFromUrl(url) !== repo || getBranchFromUrl(url) !== branch)) {
        throw new Error('saveMultipleFiles: all files must be in the same repository and branch');
    }
    const paths = files.map(({ url }) => getFilePath(url));

    const { data: ref } = await octokit.git.getRef({ owner, repo, ref: `heads/${branch}` });

    // a file we read before must not have been changed by someone else since
    for (const { url } of files) {
        const readSha = shaCache.get(url);
        if (readSha && (await getFileDataFromGitHub(url)).sha !== readSha) {
            throw conflictError(`${getFilePath(url)} was changed by someone else`);
        }
    }

    const [headline, ...body] = commitMessage.split('\n');
    try {
        const { createCommitOnBranch } = await octokit.graphql(
            `mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid url } } }`,
            {
                input: {
                    branch: { repositoryNameWithOwner: `${owner}/${repo}`, branchName: branch },
                    message: { headline, body: body.join('\n').trim() },
                    expectedHeadOid: ref.object.sha,
                    fileChanges: {
                        additions: files.map(({ content }, i) => ({ path: paths[i], contents: Buffer.from(content).toString('base64') }))
                    }
                }
            }
        );
        return createCommitOnBranch.commit;
    } catch (e) {
        if (/expected branch to point to/i.test(e.message)) {
            throw conflictError('The branch was changed by someone else');
        }
        throw e;
    } finally {
        files.forEach(({ url }) => shaCache.delete(url));
    }
};
