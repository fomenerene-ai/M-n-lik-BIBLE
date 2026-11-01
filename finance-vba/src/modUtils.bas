Attribute VB_Name = "modUtils"
Option Explicit

' Utilitaires communs : constantes, performance, tables, paramètres,
' conversions de saisie et journal d'erreurs.

Public Const APP_NOM As String = "Finances perso"
Public Const APP_VERSION As String = "1.0"

' Feuilles
Public Const FEUILLE_ACCUEIL As String = "Accueil"
Public Const FEUILLE_TRANSACTIONS As String = "Transactions"
Public Const FEUILLE_CATEGORIES As String = "Catégories"
Public Const FEUILLE_COMPTES As String = "Comptes"
Public Const FEUILLE_PARAMETRES As String = "Paramètres"
Public Const FEUILLE_LISTES As String = "Listes"
Public Const FEUILLE_JOURNAL As String = "Journal"

' Tables
Public Const TBL_TRANSACTIONS As String = "tblTransactions"
Public Const TBL_CATEGORIES As String = "tblCategories"
Public Const TBL_COMPTES As String = "tblComptes"
Public Const TBL_PARAMETRES As String = "tblParametres"
Public Const TBL_PAIEMENTS As String = "tblPaiements"

' Types d'opération
Public Const TYPE_DEPENSE As String = "Dépense"
Public Const TYPE_REVENU As String = "Revenu"
Public Const TYPE_VIREMENT As String = "Virement"

' Formats (codes anglais, indépendants de la langue d'Excel)
Public Const FORMAT_EUR As String = "#,##0.00 [$€-40C];[Red]-#,##0.00 [$€-40C];0.00 [$€-40C]"
Public Const FORMAT_DATE As String = "dd/mm/yyyy"
Public Const FORMAT_HORODATAGE As String = "dd/mm/yyyy hh:mm"
Public Const FORMAT_MOIS As String = "mmmm yyyy"

Private mNiveau As Long
Private mCalcul As XlCalculation
Private mEvenements As Boolean

' ---------------------------------------------------------------
' Performance : appels imbriqués autorisés, seul le dernier rétablit.
' ---------------------------------------------------------------
Public Sub AccelererDebut()
    If mNiveau = 0 Then
        mCalcul = Application.Calculation
        mEvenements = Application.EnableEvents
        Application.ScreenUpdating = False
        Application.EnableEvents = False
        Application.Calculation = xlCalculationManual
    End If
    mNiveau = mNiveau + 1
End Sub

Public Sub AccelererFin(Optional ByVal forcer As Boolean = False)
    If mNiveau = 0 Then Exit Sub
    mNiveau = mNiveau - 1
    If forcer Then mNiveau = 0
    If mNiveau = 0 Then
        Application.Calculation = mCalcul
        Application.EnableEvents = mEvenements
        Application.ScreenUpdating = True
    End If
End Sub

' ---------------------------------------------------------------
' Tables
' ---------------------------------------------------------------
Public Function ObtenirTable(ByVal nom As String) As ListObject
    Dim ws As Worksheet
    For Each ws In ThisWorkbook.Worksheets
        On Error Resume Next
        Set ObtenirTable = ws.ListObjects(nom)
        On Error GoTo 0
        If Not ObtenirTable Is Nothing Then Exit Function
    Next ws
End Function

Public Function TableExiste(ByVal nom As String) As Boolean
    TableExiste = Not ObtenirTable(nom) Is Nothing
End Function

Public Function IndexColonne(ByVal lo As ListObject, ByVal entete As String) As Long
    Dim lc As ListColumn
    For Each lc In lo.ListColumns
        If StrComp(lc.Name, entete, vbTextCompare) = 0 Then
            IndexColonne = lc.Index
            Exit Function
        End If
    Next lc
    Err.Raise vbObjectError + 513, "IndexColonne", _
        "Colonne « " & entete & " » introuvable dans " & lo.Name & "."
End Function

' Valeurs distinctes d'une colonne, dans l'ordre de la table.
' filtres : paires (colonne, valeur attendue), ex. "Type", "Dépense", "Active", "Oui"
Public Function ValeursDistinctes(ByVal nomTable As String, ByVal colonne As String, _
                                  ParamArray filtres() As Variant) As Variant
    Dim lo As ListObject, donnees As Variant, dict As Object
    Dim i As Long, k As Long, c As Long, nbFiltres As Long, ok As Boolean
    Dim idxFiltres() As Long, valFiltres() As String, v As String

    Set dict = CreateObject("Scripting.Dictionary")
    dict.CompareMode = vbTextCompare

    Set lo = ObtenirTable(nomTable)
    If lo Is Nothing Then GoTo Fin
    If lo.ListRows.Count = 0 Then GoTo Fin

    donnees = lo.DataBodyRange.Value
    If Not IsArray(donnees) Then          ' table d'une seule cellule
        Dim unique(1 To 1, 1 To 1) As Variant
        unique(1, 1) = donnees
        donnees = unique
    End If
    c = IndexColonne(lo, colonne)

    nbFiltres = (UBound(filtres) - LBound(filtres) + 1) \ 2
    If nbFiltres > 0 Then
        ReDim idxFiltres(1 To nbFiltres)
        ReDim valFiltres(1 To nbFiltres)
        For k = 1 To nbFiltres
            idxFiltres(k) = IndexColonne(lo, Texte(filtres(LBound(filtres) + (k - 1) * 2)))
            valFiltres(k) = Texte(filtres(LBound(filtres) + (k - 1) * 2 + 1))
        Next k
    End If

    For i = 1 To UBound(donnees, 1)
        v = Trim$(Texte(donnees(i, c)))
        ok = (Len(v) > 0)
        For k = 1 To nbFiltres
            If Not ok Then Exit For
            ok = (StrComp(Texte(donnees(i, idxFiltres(k))), valFiltres(k), vbTextCompare) = 0)
        Next k
        If ok Then
            If Not dict.Exists(v) Then dict.Add v, Empty
        End If
    Next i

Fin:
    If dict.Count > 0 Then
        ValeursDistinctes = dict.Keys
    Else
        ValeursDistinctes = Array()
    End If
End Function

' ---------------------------------------------------------------
' Paramètres (table tblParametres : Paramètre | Valeur | Description)
' ---------------------------------------------------------------
Public Function LireParam(ByVal nom As String, Optional ByVal defaut As Variant) As Variant
    Dim cellule As Range
    Set cellule = CelluleParam(nom)
    If Not cellule Is Nothing Then
        LireParam = cellule.Offset(0, 1).Value
    ElseIf Not IsMissing(defaut) Then
        LireParam = defaut
    End If
End Function

Public Sub EcrireParam(ByVal nom As String, ByVal valeur As Variant)
    Dim lo As ListObject, cellule As Range, lr As ListRow
    Set lo = ObtenirTable(TBL_PARAMETRES)
    If lo Is Nothing Then
        Err.Raise vbObjectError + 514, "EcrireParam", _
            "Table " & TBL_PARAMETRES & " absente. Lance InstallerClasseur."
    End If
    Set cellule = CelluleParam(nom)
    If cellule Is Nothing Then
        Set lr = lo.ListRows.Add
        lr.Range.Cells(1, 1).Value = nom
        lr.Range.Cells(1, 2).Value = valeur
    Else
        cellule.Offset(0, 1).Value = valeur
    End If
End Sub

Private Function CelluleParam(ByVal nom As String) As Range
    Dim lo As ListObject
    Set lo = ObtenirTable(TBL_PARAMETRES)
    If lo Is Nothing Then Exit Function
    If lo.ListRows.Count = 0 Then Exit Function
    Set CelluleParam = lo.ListColumns(1).DataBodyRange.Find( _
        What:=nom, LookIn:=xlValues, LookAt:=xlWhole, MatchCase:=False)
End Function

' Identifiant unique croissant. Se recale sur le max existant si le paramètre a été perdu.
Public Function ProchainID() As Long
    Dim dernier As Double, lo As ListObject
    dernier = Val(Texte(LireParam("DernierID", 0)))
    Set lo = ObtenirTable(TBL_TRANSACTIONS)
    If Not lo Is Nothing Then
        If lo.ListRows.Count > 0 Then
            dernier = Application.WorksheetFunction.Max(dernier, _
                lo.ListColumns(IndexColonne(lo, "ID")).DataBodyRange)
        End If
    End If
    ProchainID = CLng(dernier) + 1
    EcrireParam "DernierID", ProchainID
End Function

' ---------------------------------------------------------------
' Conversions de saisie
' ---------------------------------------------------------------
Public Function Texte(ByVal v As Variant) As String
    If IsError(v) Then Exit Function
    If IsNull(v) Then Exit Function
    If IsObject(v) Then Exit Function
    If IsArray(v) Then Exit Function
    Texte = CStr(v)
End Function

' Accepte "12,50", "12.50", "1 234,56", "12 €". Retourne False si illisible.
Public Function ParseMontant(ByVal saisie As String, ByRef montant As Double) As Boolean
    Dim s As String
    s = Trim$(saisie)
    s = Replace(s, "€", "")
    s = Replace(s, " ", "")
    s = Replace(s, Chr$(160), "")
    s = Replace(s, ChrW$(8239), "")
    s = Replace(s, ",", ".")
    If Len(s) = 0 Then Exit Function
    If s Like "*[!0-9.+-]*" Then Exit Function
    If Len(s) - Len(Replace(s, ".", "")) > 1 Then Exit Function
    montant = Round(Val(s), 2)
    ParseMontant = True
End Function

' Lit une date au format jour/mois[/année], séparateurs / - ou .
' Indépendant des paramètres régionaux de Windows.
Public Function ParseDate(ByVal saisie As String, ByRef d As Date) As Boolean
    Dim s As String, p() As String, j As Long, m As Long, a As Long
    s = Replace(Replace(Trim$(saisie), "-", "/"), ".", "/")
    If Len(s) = 0 Then Exit Function
    p = Split(s, "/")
    If UBound(p) < 1 Or UBound(p) > 2 Then Exit Function
    If Not (EstEntier(p(0)) And EstEntier(p(1))) Then Exit Function
    j = CLng(p(0))
    m = CLng(p(1))
    If UBound(p) = 2 Then
        If Not EstEntier(p(2)) Then Exit Function
        a = CLng(p(2))
        If a < 100 Then a = a + 2000
    Else
        a = Year(Date)
    End If
    If m < 1 Or m > 12 Or j < 1 Or j > 31 Or a < 1900 Or a > 9999 Then Exit Function
    d = DateSerial(a, m, j)
    If Day(d) <> j Then Exit Function   ' ex. 31/02
    ParseDate = True
End Function

Private Function EstEntier(ByVal s As String) As Boolean
    s = Trim$(s)
    EstEntier = (Len(s) > 0 And Len(s) <= 4 And Not s Like "*[!0-9]*")
End Function

' ---------------------------------------------------------------
' Erreurs
' ---------------------------------------------------------------
Public Sub GererErreur(ByVal source As String, ByVal numero As Long, ByVal description As String)
    AccelererFin True
    JournaliserErreur source, numero, description
    MsgBox "Erreur dans " & source & " :" & vbCrLf & vbCrLf & description & _
           vbCrLf & vbCrLf & "(n° " & numero & ", détail dans la feuille " & FEUILLE_JOURNAL & ")", _
           vbExclamation, APP_NOM
End Sub

Public Sub JournaliserErreur(ByVal source As String, ByVal numero As Long, ByVal description As String)
    Dim ws As Worksheet, r As Long
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(FEUILLE_JOURNAL)
    If ws Is Nothing Then
        Set ws = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count))
        ws.Name = FEUILLE_JOURNAL
        ws.Range("A1:E1").Value = Array("Horodatage", "Source", "Numéro", "Description", "Utilisateur")
        ws.Range("A1:E1").Font.Bold = True
        ws.Columns("A").NumberFormat = FORMAT_HORODATAGE
        ws.Visible = xlSheetHidden
    End If
    r = ws.Cells(ws.Rows.Count, 1).End(xlUp).Row + 1
    ws.Cells(r, 1).Value = Now
    ws.Cells(r, 2).Value = source
    ws.Cells(r, 3).Value = numero
    ws.Cells(r, 4).Value = description
    ws.Cells(r, 5).Value = Application.UserName
    On Error GoTo 0
End Sub
