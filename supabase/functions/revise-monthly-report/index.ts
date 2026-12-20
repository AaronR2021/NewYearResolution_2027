import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';
import { buildMonthlyPdf, nextVersionNumber, uploadPdf } from '../_shared/reports.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as { report_id?: string };
  if (!payload.report_id) {
    return errorResponse('report_id is required');
  }

  const { data: report } = await owner.service
    .from('monthly_reports')
    .select('*')
    .eq('id', payload.report_id)
    .eq('user_id', owner.user.id)
    .maybeSingle();

  if (!report) {
    return errorResponse('Report was not found', 404);
  }
  if (report.status !== 'unpublished' || !report.published_version_id) {
    return errorResponse('Only an unpublished previously published report can be revised', 409);
  }

  const versionNumber = await nextVersionNumber(owner.service, report.id);
  const pdf = await buildMonthlyPdf(owner.service, report.report_month);
  const versionInsert = await owner.service
    .from('monthly_report_versions')
    .insert({
      report_id: report.id,
      user_id: owner.user.id,
      version_number: versionNumber,
      staging_storage_path: 'pending',
      generated_title: pdf.title,
      generated_description: pdf.description,
      reviewed_title: pdf.title,
      reviewed_description: pdf.description,
    })
    .select('*')
    .single();

  if (versionInsert.error || !versionInsert.data) {
    return errorResponse(versionInsert.error?.message ?? 'Could not create revision', 500);
  }

  const stagingPath = `${owner.user.id}/${report.id}/${versionInsert.data.id}/staging.pdf`;
  const uploaded = await uploadPdf(owner.service, 'monthly-reports-staging', stagingPath, pdf.bytes);
  if (uploaded.error) {
    return errorResponse(uploaded.error.message, 500);
  }

  await owner.service
    .from('monthly_report_versions')
    .update({
      staging_storage_path: stagingPath,
      file_size_bytes: pdf.bytes.byteLength,
    })
    .eq('id', versionInsert.data.id);

  const updatedReport = await owner.service
    .from('monthly_reports')
    .update({
      status: 'awaiting_review',
      current_version_id: versionInsert.data.id,
    })
    .eq('id', report.id)
    .select('*')
    .single();

  return jsonResponse({ report: updatedReport.data, version_id: versionInsert.data.id });
});
