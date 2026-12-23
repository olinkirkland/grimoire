import { printPageCss } from '@/utils/sheet/sheet-paper';
import { onBeforeUnmount, onMounted } from 'vue';

/** While the component is mounted, the document knows the named print pages of every paper (`printPageCss`). */
export function usePrintPages(): void {
    let style: HTMLStyleElement | null = null;
    onMounted(() => {
        style = document.createElement('style');
        style.dataset.sheetPrintPages = '';
        style.textContent = printPageCss();
        document.head.appendChild(style);
    });
    onBeforeUnmount(() => style?.remove());
}
