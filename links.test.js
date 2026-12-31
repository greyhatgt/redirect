// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const L = require("./links.js");

const issue = (number, body, extra) => ({
	number, body, title: "https://example.com/" + number, user: { login: "SpiritSeal" },
	html_url: "https://github.com/greyhatgt/redirect/issues/" + number, ...extra
});

// Serves issues the way the GitHub API does, oldest first
function serve(issues) {
	const requests = [];
	global.fetch = async (address) => {
		requests.push(address);
		const url = new URL(address);
		const number = url.pathname.match(/issues\/(.+)$/);
		if (number) {
			const found = issues.find((i) => i.number === Number(number[1]));
			return { ok: !!found, status: found ? 200 : 404, json: async () => found };
		}
		const size = Number(url.searchParams.get("per_page"));
		const start = (Number(url.searchParams.get("page")) - 1) * size;
		return { ok: true, status: 200, json: async () => issues.slice(start, start + size) };
	};
	return requests;
}

test("finds links by slug and by issue number", async () => {
	serve([issue(1, "google"), issue(2, "weekly-meeting\r\ncampaign: fall-workshop")]);
	assert.equal((await L.findLink("google")).number, 1);
	assert.equal((await L.findLink("2")).slug, "weekly-meeting");
	assert.equal((await L.findLink("weekly-meeting")).campaign, "fall-workshop");
	assert.equal(await L.findLink("nope"), null);
	assert.equal(await L.findLink("99"), null);
});

test("finds a slug past the first page and stops once found", async () => {
	const requests = serve(Array.from({ length: 250 }, (_, i) => issue(i + 1, "link-" + (i + 1))));
	assert.equal((await L.findLink("link-250")).number, 250);
	assert.equal(requests.length, 3);
	requests.length = 0;
	await L.findLink("link-1");
	assert.equal(requests.length, 1);
	assert.equal((await L.loadLinks()).length, 250);
});

test("other users, PRs and feature requests cannot take a slug", async () => {
	serve([
		issue(1, "meeting", { user: { login: "stranger" } }),
		issue(2, "meeting", { pull_request: {} }),
		issue(3, "meeting", { title: "Improve the meeting link" }),
		issue(4, "meeting"),
		issue(5, "meeting")
	]);
	assert.equal((await L.findLink("meeting")).number, 4);
	assert.equal(await L.findLink("1"), null);
});

test("reports GitHub rate limiting instead of 'not found'", async () => {
	global.fetch = async () => ({ ok: false, status: 403 });
	await assert.rejects(L.findLink("google"), /limiting requests/);
});

test("reads links with no body or campaign", () => {
	assert.equal(L.parseLink(issue(1, null)).slug, "");
	assert.equal(L.parseLink(issue(1, "google")).campaign, "");
	assert.equal(L.parseLink(issue(1, "google\ncampaign:")).campaign, "");
});

test("accepts web URLs only", () => {
	for (const url of ["https://forms.gle/abc", "http://x.com/a,b(c)", "https://a.com/?q=1#top"]) assert.ok(L.isUrl(url), url);
	for (const url of ["javascript:alert(1)", "data:text/html,x.y", "https://", "https://forms", "https://a.com is down", "google.com"]) {
		assert.ok(!L.isUrl(url), url);
	}
	L.isUrl("https://a1.com/" + "a".repeat(5000) + "!"); // hung the old regex
});

test("checks slugs", () => {
	const links = [L.parseLink(issue(1, "taken"))];
	assert.equal(L.slugError("fall-workshop-26", links), "");
	for (const slug of ["", "taken", "manage", "index", "404", "2026", "1e3", "0x10", "Upper", "a--b", "-a", "a b", "a".repeat(65)]) {
		assert.notEqual(L.slugError(slug, links), "", slug);
	}
	assert.equal(L.toSlug("  Fall Workshop: 2026! "), "fall-workshop-2026");
	for (let i = 0; i < 500; i++) assert.equal(L.slugError(L.randomSlug(links), links), "");
});

test("a prefilled issue reads back as the same link", () => {
	const query = new URL(L.newIssueUrl("https://a.com/?x=1&y=2#z", "my-slug", "fall")).searchParams;
	const link = L.parseLink(issue(1, query.get("body"), { title: query.get("title") }));
	assert.deepEqual([link.url, link.slug, link.campaign], ["https://a.com/?x=1&y=2#z", "my-slug", "fall"]);
	assert.equal(new URL(L.newIssueUrl("https://a.com", "my-slug", "")).searchParams.get("body"), "my-slug");
});
