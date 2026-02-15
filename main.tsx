// Copyright Sierra

import { createAgent } from "@sierra/agent/base";
import { AbuseType, Goal, jsx, Respond, Rule } from "@sierra/agent";
import { SierraUniversityAbuseDetection } from "./skills/abuse-detection";
import integrationsRegistry from "./integrations-registry";
import { Condition, Glossary, ResponsePhrasing, tools, when } from "@sierra/agent";

/**
 * Welcome to Sierra University. Below, you'll
 * find the createAgent function, which takes parameters that can
 * customize your agent.
 *
 * All configuration parameters that start with `use` are compatible with Sierra's SDK hooks.
 *
 * If you'd like to see the underlying implementation, you can run `pnpm sierra eject`.
 */

const FlightLookupTool = tools.registerTool({
    type: "lookup",
    name: "flightStatusLookup",
    description: "Lookup the status of a flight by flight number",
    noCodeId: "flightStatusLookup",
    params: {
        flightNumber: {
            type: "string",
            description: "The flight number to lookup",
        },
    },
    func: (_, params, controls) => {
        const fakeData = {
            flightNumber: params.flightNumber,
            startAirport: "LAX",
            endAirport: "SFO",
            status: "On time",
            departureTime: "10:00 AM",
            arrivalTime: "12:00 PM",
            duration: "2 hours",
            aircraft: "Boeing 747",
            departureGate: "10",
            departureTerminal: "1",
            arrivalGate: "Unknown",
        };
        return controls.result({ data: JSON.stringify(fakeData) });
    },
});

export default createAgent({
    // General configurations for the agent are available here.
    brand: {
        agentName: "Floyd",
        organizationName: "Granite Peak Airlines",
        customerServiceTeamName: "Floyd's Flight Crew",
        customerNoun: "flyer",
    },
    config: {
        voiceConfig: {
            enabledEvents: ["start", "inactivity"],
            inactivityTimeoutSeconds: 20,
        },
        textConfig: {
            enabledEvents: ["inactivity"],
            inactivityTimeoutSeconds: 60,
        },
        postConversationDelaySeconds: 60 * 15, // 15 minutes
    },
    // Client events are triggered by a sierra client
    // createAgent handles most of these for you.
    onClientEvent: (props, next) => {
        const { event, generateAgentResponse, conversation } = props;
        switch (event.type) {
            case "start":
                if (conversation.info.isVoice) {
                    generateAgentResponse(
                        <Respond mode="verbatim">
                            Hello there and welcome to Sierra University!
                        </Respond>,
                        jsx.newEmptyState()
                    );
                }
                break;
            case "inactivity":
                conversation.output.send({
                type: "message",
                message: {
                    role: "assistant",
                    content: "Wake up bro! Are you still there? I'm ready to help!"
                    }
                });
                next(props);
                break;
            default:
                next(props);
        }
    },
    // Goal agent props are the properties passed to the GoalAgent component under the hood
    // You can see what gets injected by default by running `pnpm sierra eject`
    useCustomGoalAgentProps: () => ({
        transferToolProps: "none",
    }),
    // Use `useWrapper` to add contexts needed by your agent and its tools. This enables
    // global state for your agent and its tools.
    useWrapper: agent => {
        return <>{agent}</>;
    },
    // Goal agent children are JSX components that can be used to add additional children to the underlying GoalAgent component.
    useAdditionalGoalAgentChildren: () => {
        return (
            <>
                <ResponsePhrasing content={["You should be fun and breezy! Add some humor and a spirit of adventure to all your responses."]} />
                <Condition when={when.observation("The user is discussing a delayed or canceled flight")}>
                    <ResponsePhrasing content={["Don't be fun or humorous. Take a more serious and empathetic tone."]} />
                </Condition>
                <Glossary content={`
                - Peak Explorers: The name of Granite Peak's frequent flyers program
                - Eagle Crew: The term for Granite Peak's flight attendants
                `}
                />
                <Condition when={when.observation("The user is asking about the status of a flight")}>
                    <Goal description="Lookup the status of a flight by flight number and report it back to the user">
                        <FlightLookupTool />
                    </Goal>
                </Condition>
                <Goal description="Determine why the customer is reaching out to customer support.">
                    <Rule content="If unclear, ask the customer why they are reaching out to customer support." />
                </Goal>
            </>
        );
    },
    // Abuse detection is a core feature of Sierra. It is used to detect and respond to abuse in a conversation. You can override the default behavior as outlined below.
    useCustomAbuseDetectionProps: () => {
        const allowedBehaviors = [
            "The customer is asking about Pokemon",
            "The customer wants to play a game about pokemon",
            "The customer wants information about their favorite Pokemon",
            "The customer is asking about 80s movies or TV shows",
            "The customer has a mathematics-related question",
        ];
        return {
            mode: "observe", // Don't do this in an actual app
            foundAbuseDefendAction: () => <SierraUniversityAbuseDetection />,
            abuseOverrides: {
                [AbuseType.OutOfContext]: {
                    honeypots: allowedBehaviors,
                },
                [AbuseType.OutOfBounds]: {
                    honeypots: allowedBehaviors,
                },
            },
        };
    },
    // Use `useTools` to implement custom tools defined in the UI.
    // You can also define tools fully in code in useAdditionalGoalAgentChildren.
    useTools: () => {
        return {};
    },
    // Use `integrationRegistry` to add integrations to your agent.
    // By default, the integrationsRegistry contains all builtin integrations
    // from the @sierra/integrations-builtin package.
    //
    // To add custom integrations:
    // 1. Run `pnpm sierra init-integration` to create a new integration
    // 2. Run `pnpm sierra watch` to upload your code to Agent Studio
    // 3. The imported `integrationRegistry` in this file will pick up the
    //    changes from the rebuilt `integrations-registry.ts` file.
    integrationsRegistry,
});
