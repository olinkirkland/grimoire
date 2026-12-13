import Adventurer from '@/adventurer';
import { loadAdventurer } from '@/schema';
import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export const useAdventurersStore = defineStore('adventurers', () => {
    const adventurers = ref<Adventurer[]>([]);

    // Watch for changes and save to localStorage
    watch(
        adventurers,
        (newAdventurers) => {
            localStorage.setItem('adventurers', JSON.stringify(newAdventurers));
        },
        { deep: true }
    );

    // Load adventurers from localStorage
    function loadAdventurersFromLocalStorage(): void {
        const storedAdventurers = localStorage.getItem('adventurers');
        const loaded: Adventurer[] = [];
        const rejected: unknown[] = [];

        if (storedAdventurers) {
            let parsed: unknown;
            try {
                parsed = JSON.parse(storedAdventurers);
            } catch (e) {
                console.warn('Saved adventurers are not valid JSON:', e);
                rejected.push(storedAdventurers);
            }
            if (Array.isArray(parsed)) {
                for (const raw of parsed) {
                    const result = loadAdventurer(raw);
                    if (result.ok) {
                        loaded.push(result.adventurer);
                    } else {
                        console.warn('Skipping invalid saved adventurer:', result.error);
                        rejected.push(raw);
                    }
                }
            } else if (parsed !== undefined) {
                console.warn('Saved adventurers are not an array');
                rejected.push(parsed);
            }
        }

        // The save watcher overwrites 'adventurers', so keep anything we could not load in a backup key
        if (rejected.length > 0) backUpRejected(rejected);
        adventurers.value = loaded;
    }

    function backUpRejected(rejected: unknown[]): void {
        try {
            const existing = JSON.parse(localStorage.getItem('adventurers-invalid') ?? '[]');
            const previous = Array.isArray(existing) ? existing : [];
            localStorage.setItem('adventurers-invalid', JSON.stringify([...previous, ...rejected]));
        } catch (e) {
            console.warn('Could not back up invalid adventurers:', e);
        }
    }

    // Estimate bytes used by adventurers in localStorage
    function bytesUsedEstimate() {
        const jsonString = JSON.stringify(adventurers.value);
        const bytesCount = new Blob([jsonString]).size;
        return bytesCount;
    }

    // Get an adventurer by ID
    function getAdventurer(id: string): Adventurer | undefined {
        return adventurers.value.find((adventurer) => adventurer.id === id);
    }

    // Add a new adventurer
    function addAdventurer(adventurer: Adventurer): void {
        adventurers.value.push(adventurer);
    }

    // Remove a adventurer by ID
    function removeAdventurer(id: string): void {
        adventurers.value = adventurers.value.filter((adventurer) => adventurer.id !== id);
    }

    return {
        adventurers,
        loadAdventurersFromLocalStorage,
        bytesUsedEstimate,
        getAdventurer,
        addAdventurer,
        removeAdventurer
    };
});
