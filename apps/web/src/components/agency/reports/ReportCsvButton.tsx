import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api';
import { downloadReportCsv, type AgencyReportKey } from '@/services/agency.service';

interface ReportCsvButtonProps {
  reportKey: AgencyReportKey;
  params?: Record<string, string | undefined>;
}

/** Botón "Exportar CSV" reutilizado por las 4 cards de `/agency/reports` (sección 8.4). */
function ReportCsvButton({ reportKey, params }: ReportCsvButtonProps): JSX.Element {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleClick = async (): Promise<void> => {
    setIsDownloading(true);
    try {
      await downloadReportCsv(reportKey, params);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos exportar el reporte. Intenta de nuevo.'));
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void handleClick()}
      disabled={isDownloading}
    >
      <Download className="size-4" aria-hidden="true" />
      {isDownloading ? 'Exportando...' : 'Exportar CSV'}
    </Button>
  );
}

export default ReportCsvButton;
