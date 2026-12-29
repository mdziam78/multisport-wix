# Local Windows-only test helper. Credentials travel through an anonymous pipe
# to the existing test process, in memory only. Never write/echo the payload.
param([ValidateSet('sites', 'power', 'builder', 'publish')][string]$Suite = 'sites')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$env:TEMP = Join-Path $PWD '.cloudflare/playwright-temp'
$env:TMP = $env:TEMP
$retry = $true
$contractCode = if ($Suite -eq 'publish') { 'MS-07-01' } elseif ($Suite -eq 'builder') { 'MS-05-01' } elseif ($Suite -eq 'power') { 'MS-04-01' } else { 'MS-03-03' }
$testEntry = if ($Suite -eq 'publish') { 'tests/publish-preview.mjs' } elseif ($Suite -in @('power','builder')) { 'tests/power-preview.mjs' } else { 'tests/sites-preview.mjs' }
$summaryFile = if ($Suite -eq 'publish') { '.cloudflare/publication-preview-result.json' } elseif ($Suite -eq 'builder') { '.cloudflare/builder-preview-result.json' } elseif ($Suite -eq 'power') { '.cloudflare/power-preview-result.json' } else { '.cloudflare/sites-preview-result.json' }
while ($retry) {
    $form = [System.Windows.Forms.Form]::new()
    $form.Text = "$contractCode — test PREVIEW"
    $form.ClientSize = [Drawing.Size]::new(610, 520)
    $form.StartPosition = 'CenterScreen'
    $form.FormBorderStyle = 'FixedDialog'
    $form.MaximizeBox = $false
    $form.Font = [Drawing.Font]::new('Segoe UI', 11)
    $form.TopMost = $true
    $description = [Windows.Forms.Label]::new()
    $description.SetBounds(24, 18, 562, 85)
    $description.Text = "Dwa potwierdzone konta testowe na PREVIEW.`nTest zmienia wyłącznie oznaczone dane syntetyczne.`nHasła pozostają w pamięci na czas testu. Możesz normalnie poprawiać tekst."
    if ($Suite -eq 'power') { $description.Text = "Dwa potwierdzone konta testowe z oznaczonymi stronami.`nTest zmienia tylko wygląd draftu A i przywraca poprzedni.`nTreść i publikacje bez zmian. Hasła tylko w pamięci." }
    if ($Suite -eq 'builder') { $description.Text = "A: potwierdzone konto testowe BEZ strony. B: odrębne konto testowe.`nPowstaną syntetyczne drafty i prywatne zdjęcia testowe; bez publikacji.`nNastępnie normalne logowanie Cloudflare Access w trzech kartach testu." }
    if ($Suite -eq 'publish') { $description.Text = "Dwa potwierdzone konta wyłącznie do danych syntetycznych.`nTest opublikuje ich strony, sprawdzi FREE/PRO i media.`nGranty wymagają osobnej zgody w rozmowie. Hasła tylko w pamięci." }
    $form.Controls.Add($description)
    $fields = @()
    $labels = @('Konto A — e-mail', 'Konto A — hasło', 'Konto B — e-mail', 'Konto B — hasło')
    for ($i = 0; $i -lt 4; $i++) {
        $label = [Windows.Forms.Label]::new()
        $label.Text = $labels[$i]
        $label.SetBounds(24, (110 + 70 * $i), 550, 24)
        $field = [Windows.Forms.TextBox]::new()
        $field.SetBounds(24, (135 + 70 * $i), 560, 30)
        $field.UseSystemPasswordChar = ($i % 2 -eq 1)
        $form.Controls.Add($label)
        $form.Controls.Add($field)
        $fields += $field
    }
    $consent = [Windows.Forms.CheckBox]::new()
    $consent.SetBounds(24, 408, 560, 30)
    $consent.Text = 'Potwierdzam użycie kontrolowanych kont testowych.'
    $form.Controls.Add($consent)
    $run = [Windows.Forms.Button]::new()
    $run.SetBounds(345, 460, 240, 40)
    $run.Text = 'Uruchom test'
    $run.Enabled = $false
    $consent.Add_CheckedChanged({ $run.Enabled = $consent.Checked })
    $run.Add_Click({
        if (($fields | Where-Object { $_.Text.Length -eq 0 }).Count -gt 0) {
            [Windows.Forms.MessageBox]::Show('Uzupełnij wszystkie cztery pola.', 'Dane kont') | Out-Null
        } elseif ($fields[0].Text.Trim() -eq $fields[2].Text.Trim()) {
            [Windows.Forms.MessageBox]::Show('Podaj dwa różne konta testowe.', 'Dane kont') | Out-Null
        } else { $form.DialogResult = [Windows.Forms.DialogResult]::OK }
    })
    $form.Controls.Add($run)
    $form.AcceptButton = $run
    if ($form.ShowDialog() -ne [Windows.Forms.DialogResult]::OK) { $form.Dispose(); break }
    $payload = @{ consent = $true; accounts = @(
        @{ email = $fields[0].Text.Trim(); password = $fields[1].Text },
        @{ email = $fields[2].Text.Trim(); password = $fields[3].Text }
    ) } | ConvertTo-Json -Compress -Depth 4
    foreach ($field in $fields) { $field.Clear() }
    $form.Dispose()
    $started = [DateTimeOffset]::UtcNow
    $info = [Diagnostics.ProcessStartInfo]::new()
    $info.FileName = (Get-Command node).Source
    $arguments = @('--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--experimental-strip-types', $testEntry, '--credentials-stdin')
    if ($Suite -eq 'builder') { $arguments += '--builder' }
    if ($info.PSObject.Properties.Name -contains 'ArgumentList') { foreach ($argument in $arguments) { $info.ArgumentList.Add($argument) } }
    else { $info.Arguments = $arguments -join ' ' } # Fixed executable flags only; no credential in arguments.
    $info.WorkingDirectory = $PWD.Path
    $info.UseShellExecute = $false
    $info.CreateNoWindow = $true
    $info.RedirectStandardInput = $true
    $info.RedirectStandardOutput = $true
    $info.RedirectStandardError = $true
    $process = [Diagnostics.Process]::Start($info)
    $outputTask = $process.StandardOutput.ReadToEndAsync()
    $errorTask = $process.StandardError.ReadToEndAsync()
    $process.StandardInput.Write($payload)
    $process.StandardInput.Close()
    $payload = $null
    $progress = [Windows.Forms.Form]::new()
    $progress.Text = "$contractCode — trwa test"
    $progress.ClientSize = [Drawing.Size]::new(560, 130)
    $progress.StartPosition = 'CenterScreen'
    $progress.Font = [Drawing.Font]::new('Segoe UI', 11)
    $progress.TopMost = $true
    $status = [Windows.Forms.Label]::new()
    $status.SetBounds(24, 24, 510, 85)
    $status.Text = "Trwa logowanie i test API oraz podglądu.`nNie wpisuj teraz poleceń ani danych w przeglądarce.`nZamknięcie tego okna przerwie test."
    if ($Suite -eq 'builder') { $status.Text = "Zaloguj się normalnie przez Cloudflare Access w trzech otwartych kartach testu.`nTest obejmuje kreator i limity; potrwa kilka minut. Hasła tylko w pamięci.`nNie zamykaj okna podczas testu." }
    if ($Suite -eq 'publish') { $status.Text = "Zaloguj się przez Cloudflare Access w trzech kartach testu.`nTest może oczekiwać na uzgodnioną operację operatora.`nPostęp zapisuje się bez sekretów. Nie zamykaj tego okna." }
    $progress.Controls.Add($status)
    $timer = [Windows.Forms.Timer]::new()
    $timer.Interval = 300
    $timer.Add_Tick({ if ($process.HasExited) { $timer.Stop(); $progress.Close() } })
    $progress.Add_FormClosing({ if (-not $process.HasExited) { & taskkill.exe /PID $process.Id /T /F > $null 2>&1 } })
    $timer.Start()
    $progress.ShowDialog() | Out-Null
    $timer.Dispose()
    $progress.Dispose()
    $process.WaitForExit()
    # Drain output in memory; do not dump exception/response bodies into dialogs.
    $null = $outputTask.GetAwaiter().GetResult()
    $null = $errorTask.GetAwaiter().GetResult()
    $process.Dispose()
    $reportPath = Join-Path $PWD $summaryFile
    $report = if (Test-Path -LiteralPath $reportPath) { Get-Content -Raw -LiteralPath $reportPath | ConvertFrom-Json } else { $null }
    if ($report -and $report.contract -eq $contractCode -and ([DateTimeOffset]$report.startedAt) -ge $started.AddSeconds(-2) -and $report.status -eq 'passed') {
        $resultText = if ($Suite -eq 'publish') { "Publikacja: $($report.api.Count) grup API i $($report.ui.Count) grup UI. A FREE i B PRO gotowe do sprawdzenia." } elseif ($Suite -eq 'builder') { "Kreator: $($report.count) grup API i $($report.hostedUi.count) kontroli prywatnego UI. Bez publikacji." } elseif ($Suite -eq 'power') { "POWER: $($report.count) kontroli API/RLS. Wygląd draftu przywrócony." } else { "API: $($report.count) grup; korpus: $($report.corpusCount); prywatny podgląd: $($report.privateBrowserChecks)." }
        [Windows.Forms.MessageBox]::Show("Test zakończony: PASS.`n$resultText`nWynik zapisano bez sekretów. Możesz wrócić do rozmowy.", "$contractCode — wynik") | Out-Null
        $retry = $false
    } else {
        $stage = if ($report) { $report.stage } else { 'start' }
        $message = "Test nie zakończył się pozytywnie (etap: $stage).`nJeżeli błąd dotyczy logowania, sprawdź e-mail i hasło obu kont.`nSpróbować ponownie?"
        $retry = [Windows.Forms.MessageBox]::Show($message, "$contractCode — test", [Windows.Forms.MessageBoxButtons]::YesNo) -eq [Windows.Forms.DialogResult]::Yes
    }
}
