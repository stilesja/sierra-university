Welcome, Sierra University Student! This workbook contains a few code snippets that you might find
helpful when working through some of the workshops. Feel free to copy and paste to get started.

Happy coding!

## Exercise 1: Adding a new brand object.

```TypeScript
brand: {
    agentName: "",
    organizationName: "",
    customerServiceTeamName: "",
    customerNoun: "",
},
```

## Exercise 2: Adding a tool

```TypeScript

const MyAmazingTool = tools
    .registerTool({
        type: "lookup",
        name: "ToolName",
        description: "Tool description goes here",
        noCodeId: "tool-name",
        params: {},
        func: (ctx, params, controls) => {
            return controls.result({
                data: {},
            });
        },
    });

```

Note that if you create this in an external file, you'll want to reference it in useTools

```TypeScript
    useTools: () => {
        return [MyAmazingTool];
    },
```

## Exercise 3: Integrations

Building your own cat fact integration? To call an API, you can use Sierra's `jsonSync` method

```TypeScript
const response = fetch.jsonSync(
    `https://some_url`,
    { method: "GET" }
)?.body;
```

This response will be a JSON object that you can return.

To define your object properties, add an object like this. Make sure the keys match up with the keys
in your response object.

```TypeScript
properties: {
    property_name: { type: "string", description: "Description Goes here" },
    another_property: { type: "number", description: "Another description" },
},
```

## Exercise 4: Transfers

Your basic transfer

```TypeScript
  useCustomGoalAgentProps: () => {
      const output = useOutput();
      // Useful for generating a summary
      const conversation = useConversation();
      const brand = useBrand();

      return {
        transferToolProps: {
          params: {
            parameter_name: toolParam.string("A parameter you might want the agent to pass in"),
            another_parameter: toolParam.string("An optional parameter", { optional: true }),
          },

          func: (params, controls) => {
            const summary = summarizeConversation({
                brand,
                messages: conversation,
                lengthInstructions: ["50 words at most"],
                additionalInstructions: [],
            });
            info(`Summary: ${summary}`);

            // Perform some other logic here!

            // Want to transfer?
            output.send({
                type: "transfer",
                isSync: true,
                data: {},
                transferData: {
                    custom: {
                        data: data_value,
                    }
                }
            });
            return controls.result({
                data: {
                    transfer: "success"
                }
            });
          },
        },
      };
    },
```

## Exercise 5: Attachments

Here's some code to create an attachment from a tool

```TypeScript
const MyAttachmentTool = tools
    .registerTool({
        type: "lookup",
        name: "myAttachmentTool",
        description: "Description",
        noCodeId: "my-attachment-tool",
        params: {},
        func: (ctx, params, controls) => {
            return controls.result({
                data: {},
                attachments: {
                    id: "group-attachment-id",
                    description: "Describe the attachment to the LLM here",
                    data: [
                        {
                            type: "custom",
                            data: {
                                type: "unique-attachment-id",
                                other_data_goes_here: true
                            },
                        },
                    ],
                },

            });
        },
    });
```

Once you've run `pnpm sierra init-web`, add these snippets to your web/main.tsx file:

```TypeScript

type MyAttachmentPayload = {
    type: "unique-attachment-id";
    other_data_goes_here: boolean;
};

const MyAttachmentDeclaration = reactDeclaration<MyAttachmentPayload>({
    type: "unique-attachment-id", // This should match
    name: "My Attachment",
    description: "My custom attachment",
    renderPreview: data => {
        return <div style={{ color: "cyan" }}>{data.other_data_goes_here}</div>;
    },
    render: data => {
        return <div style={{ color: "hotpink" }}>{data.other_data_goes_here}</div>;
    },
});
```

### Exercise 5 Extra Credit: File uploads

Add the EnableFileUploads component to a journey where you want to enable user attachments

```tsx
<Condition...>
<EnableFileUploads
    mimeTypes={["image/jpeg", "image/png", "image/gif", "image/webp"]}
    mode="temporary"
>
<TheRestOfTheJourneyGoesHere />
</EnableFileUploads>
</Condition>
```

You can use logic like this to analyze the conversation and fetch recent attachments

```typescript
function getImageUrlsFromLastMessage(conversation: StandardMessage[]): string[] {
    const userMessages = conversation.filter(msg => msg.role === "user");
    const lastUserMessage = userMessages[userMessages.length - 1];
    const attachments = lastUserMessage?.attachments ?? [];

    return attachments
        .filter(att => att.type === "file" && att.data?.mimeType?.startsWith("image/"))
        .map(att => (att as FileAttachment).data.url);
}
```

And a tool like this can be used to analyze that data

```tsx
function AnalyzeLatestImageTool() {
    const conversation = useConversation();

    const latestImageUrls = useMemo(
        () => getImageUrlsFromLastMessage(conversation as StandardMessage[]),
        [conversation.length]
    );

    const analyses = useAnalyzeImages(
        "Describe what you want our analyze images hook to do here",
        latestImageUrls.length > 0 ? latestImageUrls : []
    );

    return (
        <LookupTool
            name="AnalyzeLatestImage"
            description="Analyze and describe the most recent image uploaded by the customer"
            params={{}}
            func={(params, controls) => {
                const description =
                    analyses.length > 0
                        ? analyses.map(a => a.analysis).join("\n\n")
                        : "No image has been uploaded yet";

                return controls.result({
                    data: analyses,
                    instructions: "Share this image analysis with the customer.",
                });
            }}
        />
    );
}
```
