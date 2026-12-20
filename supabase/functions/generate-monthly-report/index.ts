import { createServiceClient, getSingleOwnerProfile } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';
import { buildMonthlyPdf, monthStart, nextVersionNumber, uploadPdf } from '../_shared/reports.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const expected = Deno.env.get('REPORT_GENERATION_SECRET');
  const provided = req.headers.get('x-report-generation-secret');
  if (!expected || provided !== expected) {
    return errorResponse('Report generation secret is required', 401);
  }

  const payload = await req.json().catch(() => ({})) as { year?: number; month?: number };
  const now = new Date();
  const year = payload.year ?? now.getUTCFullYear();
  const month = payload.month ?? now.getUTCMonth() + 1;
  if (!year || month < 1 || month > 12) {
    return errorResponse('year and month are required');
  }

  const service = createServiceClient();
  const profile = await getSingleOwnerProfile(service);
  if (!profile) {
    return errorResponse('Owner profile is required', 409);
  }

  const reportMonth = monthStart(year, month);
  let { data: report } = await service
    .from('monthly_reports')
    .select('*')
    .eq('user_id', profile.id)
    .eq('report_month', reportMonth)
    .maybeSingle();

  if (report?.status === 'published') {
    return jsonResponse({ skipped: true, reason: 'published', report });
  }

  if (report?.status === 'unpublished') {
    return errorResponse('Unpublished reports must be revised explicitly', 409);
  }

  if (!report) {
    const created = await service
      .from('monthly_reports')
      .insert({
        user_id: profile.id,
        report_month: reportMonth,
        status: 'awaiting_review',
      })
      .select('*')
      .single();
    if (created.error || !created.data) {
      return errorResponse(created.error?.message ?? 'Could not create report', 500);
    }
    report = created.data;
  }

  const versionNumber = await nextVersionNumber(service, report.id);
  const pdf = await buildMonthlyPdf(service, reportMonth);
  const versionInsert = await service
    .from('monthly_report_versions')
    .insert({
      report_id: report.id,
      user_id: profile.id,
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
    return errorResponse(versionInsert.error?.message ?? 'Could not create report version', 500);
  }

  const stagingPath = `${profile.id}/${report.id}/${versionInsert.data.id}/staging.pdf`;
  const uploaded = await uploadPdf(service, 'monthly-reports-staging', stagingPath, pdf.bytes);
  if (uploaded.error) {
    return errorResponse(uploaded.error.message, 500);
  }

  const updatedVersion = await service
    .from('monthly_report_versions')
    .update({
      staging_storage_path: stagingPath,
      file_size_bytes: pdf.bytes.byteLength,
    })
    .eq('id', versionInsert.data.id)
    .select('*')
    .single();

  const updatedReport = await service
    .from('monthly_reports')
    .update({
      status: 'awaiting_review',
      current_version_id: versionInsert.data.id,
    })
    .eq('id', report.id)
    .select('*')
    .single();

  return jsonResponse({
    report: updatedReport.data,
    version: updatedVersion.data,
  });
});
