/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { DisposableStore } from '../../../../../base/common/lifecycle.js';
import { IMarkdownString } from '../../../../../base/common/htmlContent.js';
import { localize, localize2 } from '../../../../../nls.js';
import { Action2, MenuId, registerAction2 } from '../../../../../platform/actions/common/actions.js';
import { CommandsRegistry } from '../../../../../platform/commands/common/commands.js';
import { ContextKeyExpr } from '../../../../../platform/contextkey/common/contextkey.js';
import { IInstantiationService, ServicesAccessor } from '../../../../../platform/instantiation/common/instantiation.js';
import { IQuickInputService, IQuickPickItem } from '../../../../../platform/quickinput/common/quickInput.js';
import { TerminalCapability } from '../../../../../platform/terminal/common/capabilities/capabilities.js';
import { ChatViewId } from '../../../chat/browser/chat.js';
import { ChatContextKeys } from '../../../chat/common/actions/chatContextKeys.js';
import { IChatService } from '../../../chat/common/chatService/chatService.js';
import { ITerminalChatService, ITerminalEditorService, ITerminalGroupService, ITerminalInstance, ITerminalService } from '../../../terminal/browser/terminal.js';
import { getIconId } from '../../../terminal/browser/terminalIcon.js';
import { TerminalChatCommandId, TerminalChatContextKeys } from './terminalChat.js';

const maxDetailLength = 80;

function lastCommandLabel(command: string): string {
	return localize('chatTerminal.lastCommand', "Last: {0}", command);
}

/**
 * Reveals terminals that chat tool sessions (such as agent host sessions) created but that are not
 * shown in the terminal view. The chat entry in the terminal tabs list runs this action.
 */
registerAction2(class ShowChatTerminalsAction extends Action2 {
	constructor() {
		super({
			id: TerminalChatCommandId.ViewHiddenChatTerminals,
			title: localize2('viewHiddenChatTerminals', "View Hidden Chat Terminals"),
			category: localize2('terminalCategory', "Terminal"),
			f1: true,
			precondition: ContextKeyExpr.and(TerminalChatContextKeys.hasHiddenChatTerminals, ChatContextKeys.enabled),
			menu: [{
				id: MenuId.ViewTitle,
				when: ContextKeyExpr.and(TerminalChatContextKeys.hasHiddenChatTerminals, ContextKeyExpr.equals('view', ChatViewId)),
				group: 'terminal',
				order: 0,
				isHiddenByDefault: true
			}]
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const terminalService = accessor.get(ITerminalService);
		const groupService = accessor.get(ITerminalGroupService);
		const editorService = accessor.get(ITerminalEditorService);
		const terminalChatService = accessor.get(ITerminalChatService);
		const quickInputService = accessor.get(IQuickInputService);
		const instantiationService = accessor.get(IInstantiationService);
		const chatService = accessor.get(IChatService);

		const visible = new Set<ITerminalInstance>([...groupService.instances, ...editorService.instances]);
		const hidden = new Map<number, ITerminalInstance>();
		for (const instance of terminalChatService.getToolSessionTerminalInstances()) {
			if (!visible.has(instance)) {
				hidden.set(instance.instanceId, instance);
			}
		}

		if (hidden.size === 0) {
			return;
		}

		const reveal = async (instance: ITerminalInstance) => {
			terminalService.setActiveInstance(instance);
			await terminalService.revealTerminal(instance);
		};

		// With a single hidden terminal, show it directly without the quick pick
		if (hidden.size === 1) {
			const instance = Array.from(hidden.values())[0];
			await reveal(instance);
			await terminalService.focusInstance(instance);
			return;
		}

		const items: IQuickPickItem[] = [];
		for (const instance of hidden.values()) {
			const iconId = instantiationService.invokeFunction(getIconId, instance);
			const lastCommand = instance.capabilities.get(TerminalCapability.CommandDetection)?.commands.at(-1)?.command;

			const chatSessionResource = terminalChatService.getChatSessionResourceForInstance(instance);
			const description = chatSessionResource
				? chatService.getSession(chatSessionResource)?.title ?? chatService.getSessionTitle(chatSessionResource)
				: undefined;

			let detail: string | undefined;
			let tooltip: string | IMarkdownString | undefined;
			if (lastCommand) {
				// Show only the first line, shortened, and keep the full command in the tooltip
				const commandLines = lastCommand.split('\n');
				const firstLine = commandLines[0];
				const displayCommand = firstLine.length > maxDetailLength ? `${firstLine.substring(0, maxDetailLength)}…` : firstLine;
				detail = lastCommandLabel(displayCommand);
				if (commandLines.length > 1) {
					tooltip = { value: `\`\`\`\n${lastCommand}\n\`\`\``, supportThemeIcons: true };
				} else if (firstLine.length > maxDetailLength) {
					tooltip = lastCommandLabel(lastCommand);
				}
			}

			items.push({
				label: `$(${iconId}) ${instance.title}`,
				description,
				detail,
				tooltip,
				id: String(instance.instanceId),
			});
		}

		const disposables = new DisposableStore();
		const quickPick = disposables.add(quickInputService.createQuickPick<IQuickPickItem>());
		quickPick.placeholder = localize('selectChatTerminal', "Select a chat terminal to show and focus");
		quickPick.title = localize('showChatTerminals.title', "Chat Terminals");
		quickPick.items = items;
		quickPick.canSelectMany = false;
		quickPick.matchOnDescription = true;
		quickPick.matchOnDetail = true;
		disposables.add(quickPick.onDidAccept(async () => {
			const instance = quickPick.selectedItems[0]?.id !== undefined ? hidden.get(Number(quickPick.selectedItems[0].id)) : undefined;
			if (instance) {
				await reveal(instance);
				quickPick.hide();
				await terminalService.focusInstance(instance);
			} else {
				quickPick.hide();
			}
		}));
		disposables.add(quickPick.onDidHide(() => disposables.dispose()));
		quickPick.show();
	}
});

/**
 * Reveals and focuses the terminal that a chat request with the given terminal execution id runs
 * in. The question carousel in chat runs this to jump to the terminal it is asking about.
 */
CommandsRegistry.registerCommand(TerminalChatCommandId.FocusTerminalByExecutionId, async (accessor, executionId: string) => {
	const instance = accessor.get(ITerminalChatService).getTerminalInstanceByExecutionId(executionId);
	if (instance) {
		const terminalService = accessor.get(ITerminalService);
		terminalService.setActiveInstance(instance);
		await terminalService.revealActiveTerminal();
		instance.focus();
	}
});
