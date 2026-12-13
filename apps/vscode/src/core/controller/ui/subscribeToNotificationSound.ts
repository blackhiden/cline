import { Empty, EmptyRequest } from "@shared/proto/cline/common"
import { Logger } from "@/shared/services/Logger"
import { getRequestRegistry, StreamingResponseHandler } from "../grpc-handler"
import { Controller } from "../index"

// Keep track of active notification sound subscriptions
const activeNotificationSoundSubscriptions = new Set<StreamingResponseHandler<Empty>>()

/**
 * Subscribe to notification sound events
 * @param controller The controller instance
 * @param request The empty request
 * @param responseStream The streaming response handler
 * @param requestId The ID of the request (passed by the gRPC handler)
 */
export async function subscribeToNotificationSound(
	_controller: Controller,
	_request: EmptyRequest,
	responseStream: StreamingResponseHandler<Empty>,
	requestId?: string,
): Promise<void> {
	activeNotificationSoundSubscriptions.add(responseStream)

	const cleanup = () => {
		activeNotificationSoundSubscriptions.delete(responseStream)
	}

	if (requestId) {
		getRequestRegistry().registerRequest(requestId, cleanup, { type: "notificationSound_subscription" }, responseStream)
	}
}

/**
 * Send a notification sound event to all active subscribers
 */
export async function sendNotificationSoundEvent(): Promise<void> {
	const promises = Array.from(activeNotificationSoundSubscriptions).map(async (responseStream) => {
		try {
			const event = Empty.create({})
			await responseStream(
				event,
				false, // Not the last message
			)
		} catch (error) {
			Logger.error("Error sending notification sound event:", error)
			activeNotificationSoundSubscriptions.delete(responseStream)
		}
	})

	await Promise.all(promises)
}
