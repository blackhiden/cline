import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

type FakeOscillator = {
	type: string
	frequency: { setValueAtTime: ReturnType<typeof vi.fn> }
	connect: ReturnType<typeof vi.fn>
	start: ReturnType<typeof vi.fn>
	stop: ReturnType<typeof vi.fn>
}

type FakeBufferSource = {
	buffer: unknown
	connect: ReturnType<typeof vi.fn>
	start: ReturnType<typeof vi.fn>
}

class FakeAudioContext {
	static instances: FakeAudioContext[] = []
	static initialState = "running"
	static resumeImpl: () => Promise<void> = () => Promise.resolve()
	static decodeImpl: () => Promise<unknown> = () => Promise.resolve({})
	state = FakeAudioContext.initialState
	currentTime = 0
	destination = {}
	oscillators: FakeOscillator[] = []
	bufferSources: FakeBufferSource[] = []
	resume = vi.fn(() =>
		FakeAudioContext.resumeImpl().then(() => {
			this.state = "running"
		}),
	)
	decodeAudioData = vi.fn(() => FakeAudioContext.decodeImpl())

	constructor() {
		FakeAudioContext.instances.push(this)
	}

	createGain() {
		return {
			gain: {
				setValueAtTime: vi.fn(),
				linearRampToValueAtTime: vi.fn(),
				exponentialRampToValueAtTime: vi.fn(),
			},
			connect: vi.fn(),
		}
	}

	createOscillator(): FakeOscillator {
		const oscillator: FakeOscillator = {
			type: "sine",
			frequency: { setValueAtTime: vi.fn() },
			connect: vi.fn(),
			start: vi.fn(),
			stop: vi.fn(),
		}
		this.oscillators.push(oscillator)
		return oscillator
	}

	createBufferSource(): FakeBufferSource {
		const source: FakeBufferSource = {
			buffer: undefined,
			connect: vi.fn(),
			start: vi.fn(),
		}
		this.bufferSources.push(source)
		return source
	}
}

class FakeAudio {
	static instances: FakeAudio[] = []
	static playImpl: () => Promise<void> = () => Promise.resolve()
	src: string
	volume = 1
	play = vi.fn(() => FakeAudio.playImpl())
	private listeners = new Map<string, Array<() => void>>()

	constructor(src: string) {
		this.src = src
		FakeAudio.instances.push(this)
	}

	addEventListener(type: string, listener: () => void) {
		const listeners = this.listeners.get(type) ?? []
		listeners.push(listener)
		this.listeners.set(type, listeners)
	}

	emit(type: string) {
		for (const listener of this.listeners.get(type) ?? []) {
			listener()
		}
	}
}

/** Loads a fresh copy of the module so its module-level AudioContext cache is reset. */
async function loadModule() {
	vi.resetModules()
	return import("../notificationSound")
}

describe("playNotificationSound", () => {
	beforeEach(() => {
		FakeAudioContext.instances = []
		FakeAudioContext.initialState = "running"
		FakeAudioContext.resumeImpl = () => Promise.resolve()
		FakeAudioContext.decodeImpl = () => Promise.resolve({})
		FakeAudio.instances = []
		FakeAudio.playImpl = () => Promise.resolve()
		vi.stubGlobal("AudioContext", FakeAudioContext)
		vi.stubGlobal("Audio", FakeAudio)
		vi.spyOn(console, "error").mockImplementation(() => {})
	})

	afterEach(() => {
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
	})

	it("plays the synthesized ping when no sound is selected", async () => {
		const { playNotificationSound } = await loadModule()

		playNotificationSound(undefined, 50)

		expect(FakeAudio.instances).toHaveLength(0)
		expect(FakeAudioContext.instances).toHaveLength(1)
		expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
	})

	it("schedules the synthesized ping after a suspended audio context resumes", async () => {
		FakeAudioContext.initialState = "suspended"
		const { playNotificationSound } = await loadModule()

		playNotificationSound(undefined, 50)

		expect(FakeAudioContext.instances[0].resume).toHaveBeenCalledOnce()
		expect(FakeAudioContext.instances[0].oscillators).toHaveLength(0)
		await vi.waitFor(() => {
			expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
		})
	})

	it("unlocks the shared audio context on demand", async () => {
		FakeAudioContext.initialState = "suspended"
		const { unlockNotificationAudio } = await loadModule()

		unlockNotificationAudio()

		expect(FakeAudioContext.instances[0].resume).toHaveBeenCalledOnce()
	})

	it("plays the synthesized ping for the special 'synth' sound", async () => {
		const { playNotificationSound, SYNTH_SOUND_NAME } = await loadModule()

		playNotificationSound({ name: SYNTH_SOUND_NAME, url: "" }, 50)

		expect(FakeAudio.instances).toHaveLength(0)
		expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
	})

	it("plays the synthesized ping when the selected sound has no URL", async () => {
		const { playNotificationSound } = await loadModule()

		playNotificationSound({ name: "missing.mp3", url: "" }, 50)

		expect(FakeAudio.instances).toHaveLength(0)
		expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
	})

	it("plays a bundled sound file at the requested volume", async () => {
		const { playNotificationSound } = await loadModule()

		playNotificationSound({ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }, 25)

		expect(FakeAudio.instances).toHaveLength(1)
		expect(FakeAudio.instances[0].src).toBe("data:audio/mpeg;base64,AAAA")
		expect(FakeAudio.instances[0].volume).toBeCloseTo(0.25)
		expect(FakeAudio.instances[0].play).toHaveBeenCalledTimes(1)
		expect(FakeAudioContext.instances).toHaveLength(0)
	})

	it("clamps the volume to the 0..1 range", async () => {
		const { playNotificationSound } = await loadModule()

		playNotificationSound({ name: "loud.mp3", url: "data:audio/mpeg;base64,AAAA" }, 150)
		playNotificationSound({ name: "quiet.mp3", url: "data:audio/mpeg;base64,BBBB" }, -20)
		playNotificationSound({ name: "nan.mp3", url: "data:audio/mpeg;base64,CCCC" }, Number.NaN)

		expect(FakeAudio.instances[0].volume).toBe(1)
		expect(FakeAudio.instances[1].volume).toBe(0)
		expect(FakeAudio.instances[2].volume).toBeCloseTo(0.5)
	})

	it("plays the bundled file through Web Audio when HTMLAudio playback is rejected", async () => {
		FakeAudio.playImpl = () => Promise.reject(new Error("NotAllowedError"))
		const { playNotificationSound } = await loadModule()

		playNotificationSound({ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }, 50)

		await vi.waitFor(() => {
			expect(FakeAudioContext.instances).toHaveLength(1)
			expect(FakeAudioContext.instances[0].bufferSources).toHaveLength(1)
			expect(FakeAudioContext.instances[0].oscillators).toHaveLength(0)
		})
	})

	it("falls back to the synthesized ping when the file cannot be played", async () => {
		const { playNotificationSound } = await loadModule()
		FakeAudio.playImpl = () => Promise.reject(new Error("NotSupportedError"))
		FakeAudioContext.decodeImpl = () => Promise.reject(new Error("decode failed"))

		playNotificationSound({ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }, 50)

		await vi.waitFor(() => {
			expect(FakeAudioContext.instances).toHaveLength(1)
			expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
		})
	})

	it("plays the fallback after resuming when file playback fails", async () => {
		FakeAudioContext.initialState = "suspended"
		FakeAudio.playImpl = () => Promise.reject(new Error("NotSupportedError"))
		FakeAudioContext.decodeImpl = () => Promise.reject(new Error("decode failed"))
		const { playNotificationSound } = await loadModule()

		playNotificationSound({ name: "anime-ahh.mp3", url: "data:audio/mpeg;base64,AAAA" }, 50)

		await vi.waitFor(() => {
			expect(FakeAudioContext.instances[0].resume).toHaveBeenCalledOnce()
			expect(FakeAudioContext.instances[0].oscillators).toHaveLength(2)
		})
	})
})
