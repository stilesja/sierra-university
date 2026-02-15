// Copyright Sierra

import {
    type ArticleBatch,
    fetch,
    type FetchKnowledgeInput,
    info,
    NewCrawledKnowledgeBase,
    type Scraper,
    type ExtractedContent,
    logging,
} from "@sierra/agent";
import parse from "node-html-parser";
import TurndownService from "@sierra/turndown";

type PokemonItem = {
    id: number;
    name: string;
    cost: number;
    fling_power: number;
    fling_effect: {
        name: string;
        url: string;
    };
    attributes: {
        name: string;
        url: string;
    }[];
    category: {
        name: string;
        url: string;
    };
    effect_entries: {
        effect: string;
        short_effect: string;
        language: {
            name: string;
            url: string;
        };
    }[];
    flavor_text_entries: {
        text: string;
        version_group: {
            name: string;
            url: string;
        };
        language: {
            name: string;
            url: string;
        };
    }[];
    game_indices: {
        game_index: number;
        generation: {
            name: string;
            url: string;
        };
    }[];
    names: {
        name: string;
        language: {
            name: string;
            url: string;
        };
    }[];
    sprites: {
        default: string;
    };
    held_by_pokemon: {
        pokemon: {
            name: string;
            url: string;
        };
        version_details: {
            rarity: number;
            version: {
                name: string;
                url: string;
            };
        }[];
    }[];
    baby_trigger_for: {
        url: string;
    };
};

function* fetchPokemonItems(input: FetchKnowledgeInput): Generator<ArticleBatch> {
    let idCounter = 1;
    let stop = false;
    while (!stop) {
        const url = `https://pokeapi.co/api/v2/item/${idCounter}/`;
        const response = fetch.jsonSync<PokemonItem>(
            `https://pokeapi.co/api/v2/item/${idCounter}/`
        );
        if (response.status !== 200) {
            info("No more items to fetch");
            stop = true;
        } else if (response.body) {
            yield {
                error: null,
                articles: [
                    {
                        title: response.body.name,
                        sourceUrl: url,
                        body: generateItemArticleBody(response.body),
                    },
                ],
            };
        }
        idCounter++;
    }
}

function generateItemArticleBody(item: PokemonItem): string {
    return `# ${item.name}

**Category:** ${item.category.name}

**Cost:** ${item.cost}

**Description:** ${
        item.flavor_text_entries.find(entry => entry.language.name === "en")?.text ??
        "No description available"
    }

**Effect:** ${
        item.effect_entries.find(entry => entry.language.name === "en")?.short_effect ??
        "No effect information available"
    }

**Attributes:**
${item.attributes.map(attr => `- ${attr.name}`).join("\n") || "No attributes listed"}

**Game Indices:**
${
    item.game_indices.map(game => `- ${game.generation.name} (${game.game_index})`).join("\n") ||
    "No game indices available"
}

**Held by Pokemon:**
${
    item.held_by_pokemon
        .map(
            held =>
                `- ${held.pokemon.name} (Rarity: ${held.version_details[0]?.rarity ?? "Unknown"})`
        )
        .join("\n") || "No Pokemon hold this item"
}`;
}

class PokemonWikipediaScraper implements Scraper {
    baseUrl = "https://en.wikipedia.org";
    targetPage = "https://en.wikipedia.org/wiki/Pok%C3%A9mon";

    commonHeaders() {
        return {
            "user-agent": "Mozilla/5.0 (compatible; SierraCrawler/1.0)",
            "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        };
    }

    rootLinks() {
        return [this.targetPage];
    }

    extractContent(url: string, body: string): ExtractedContent {
        logging.info(`Extracting content for Pokemon Wikipedia page: ${url}`);

        const root = parse(body);
        const turndown = new TurndownService({
            headingStyle: "atx",
            linkStyle: "inlined",
        });

        turndown.remove(["script", "style", "noscript", "nav", "footer"]);
        turndown.remove(node => {
            if (node.classList.contains("navbox")) {
                return true;
            }
            if (node.classList.contains("infobox")) {
                return true;
            }
            if (node.classList.contains("metadata")) {
                return true;
            }
            if (node.classList.contains("mbox")) {
                return true;
            }
            if (node.getAttribute("role") === "navigation") {
                return true;
            }
            return false;
        });

        const title = root.querySelector("h1")?.textContent ?? "Pokemon";
        const contentDiv = root.querySelector("#mw-content-text .mw-parser-output");

        if (contentDiv) {
            const paragraphs = contentDiv.querySelectorAll("p, h2, h3, ul, ol");
            let contentHtml = "";

            for (const elem of paragraphs) {
                contentHtml += elem.outerHTML;
            }

            const markdown = turndown.turndown(contentHtml);

            return {
                articles: [
                    {
                        title,
                        body: markdown,
                        sourceUrl: url,
                    },
                ],
                links: [],
            };
        }

        return { articles: [], links: [] };
    }
}

const knowledgeBases = [
    {
        name: "Pokemon Items",
        fetchKnowledge: fetchPokemonItems,
    },
    NewCrawledKnowledgeBase("Pokemon Wikipedia", new PokemonWikipediaScraper(), {
        useBrowser: false,
        wait: 2000,
        retries: 2,
        concurrency: 1,
        maxErrorRate: 0.1,
    }),
];

export default knowledgeBases;
