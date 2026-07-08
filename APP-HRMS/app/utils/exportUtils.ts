/**
 * exportUtils.ts
 * Platform-safe CSV and PDF export helpers.
 * On web  → uses Blob + <a> download (no expo-file-system needed).
 * On native → uses expo-file-system + expo-sharing + expo-print.
 */

import { Platform, Alert } from 'react-native';

// ─── types ────────────────────────────────────────────────────────────────────

export type ExportRow = Record<string, string | number>;

// ─── CSV ──────────────────────────────────────────────────────────────────────

export async function exportToCSV(
  headers: string[],
  rows: (string | number)[][],
  fileName: string
) {
  const csvContent = [
    headers.join(','),
    ...rows.map((r) =>
      r
        .map((cell) =>
          typeof cell === 'string' && cell.includes(',')
            ? `"${cell.replace(/"/g, '""')}"`
            : cell
        )
        .join(',')
    ),
  ].join('\n');

  if (Platform.OS === 'web') {
    // ── Web: Blob download ──────────────────────────────────────────────────
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${fileName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } else {
    // ── Native: expo-file-system + expo-sharing ─────────────────────────────
   const FileSystem = await import('expo-file-system/legacy');
    const Sharing = await import('expo-sharing');

    const fileUri = FileSystem.documentDirectory + `${fileName}.csv`;
    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
     encoding: 'utf8' as any,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Export CSV',
        UTI: 'public.comma-separated-values-text',
      });
    } else {
      Alert.alert('Exported', `File saved to: ${fileUri}`);
    }
  }
}

// ─── PDF ──────────────────────────────────────────────────────────────────────

export async function exportToPDF(html: string, fileName: string) {
  if (Platform.OS === 'web') {
    // ── Web: open print dialog in a new window ──────────────────────────────
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      Alert.alert('Blocked', 'Please allow pop-ups to export PDF.');
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    // Optional: close after print dialog
    // printWindow.close();
  } else {
    // ── Native: expo-print + expo-sharing ────────────────────────────────────
    const Print = await import('expo-print');
    const FileSystem = await import('expo-file-system/legacy');
    const Sharing = await import('expo-sharing');

    const { uri } = await Print.printToFileAsync({ html, base64: false });
    const destUri = FileSystem.documentDirectory + `${fileName}.pdf`;
    await FileSystem.moveAsync({ from: uri, to: destUri });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(destUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Export PDF',
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('Exported', 'PDF saved to documents.');
    }
  }
}