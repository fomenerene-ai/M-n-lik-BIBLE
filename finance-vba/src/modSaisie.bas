Attribute VB_Name = "modSaisie"
Option Explicit

' Points d'entrée utilisateur : boutons de l'accueil et raccourci Ctrl+Maj+N.

Public Sub OuvrirSaisie()
    Dim f As Object
    On Error GoTo Erreur

    If Not TableExiste(TBL_TRANSACTIONS) Then
        If MsgBox("Classeur pas encore installé. Lancer l'installation maintenant ?", _
                  vbYesNo + vbQuestion, APP_NOM) = vbNo Then Exit Sub
        InstallerClasseur
        If Not TableExiste(TBL_TRANSACTIONS) Then Exit Sub
    End If

    ' Liaison tardive : le projet compile même si le formulaire manque encore.
    On Error Resume Next
    Set f = VBA.UserForms.Add("frmSaisie")
    On Error GoTo Erreur
    If f Is Nothing Then
        MsgBox "Formulaire « frmSaisie » introuvable." & vbCrLf & _
               "Crée-le dans l'éditeur VBA (voir README, étape 3).", vbExclamation, APP_NOM
        Exit Sub
    End If

    f.Show vbModal
    Unload f
    Exit Sub

Erreur:
    GererErreur "modSaisie.OuvrirSaisie", Err.Number, Err.Description
End Sub

Public Sub AllerAccueil()
    AllerFeuille FEUILLE_ACCUEIL
End Sub

Public Sub AllerTransactions()
    Dim lo As ListObject
    AllerFeuille FEUILLE_TRANSACTIONS
    Set lo = ObtenirTable(TBL_TRANSACTIONS)
    If lo Is Nothing Then Exit Sub
    If lo.ListRows.Count > 0 Then
        Application.Goto lo.ListRows(lo.ListRows.Count).Range.Cells(1, 1), False
    End If
End Sub

Public Sub AllerCategories()
    AllerFeuille FEUILLE_CATEGORIES
End Sub

Public Sub AllerComptes()
    AllerFeuille FEUILLE_COMPTES
End Sub

Private Sub AllerFeuille(ByVal nom As String)
    On Error Resume Next
    ThisWorkbook.Worksheets(nom).Activate
    If Err.Number <> 0 Then
        MsgBox "Feuille « " & nom & " » introuvable. Lance InstallerClasseur.", vbExclamation, APP_NOM
    End If
    On Error GoTo 0
End Sub
