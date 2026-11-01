Attribute VB_Name = "modSetup"
Option Explicit

' Création de la structure du classeur. Relançable sans risque :
' feuilles et tables déjà présentes sont conservées avec leurs données,
' seuls formats, listes, validations et boutons sont réappliqués.

Public Sub InstallerClasseur()
    Dim wsAcc As Worksheet, wsTr As Worksheet, wsCat As Worksheet
    Dim wsCpt As Worksheet, wsPar As Worksheet, wsLst As Worksheet
    Dim termine As Boolean

    On Error GoTo Erreur
    AccelererDebut

    Set wsAcc = ObtenirOuCreerFeuille(FEUILLE_ACCUEIL, Nothing)
    Set wsTr = ObtenirOuCreerFeuille(FEUILLE_TRANSACTIONS, wsAcc)
    Set wsCat = ObtenirOuCreerFeuille(FEUILLE_CATEGORIES, wsTr)
    Set wsCpt = ObtenirOuCreerFeuille(FEUILLE_COMPTES, wsCat)
    Set wsPar = ObtenirOuCreerFeuille(FEUILLE_PARAMETRES, wsCpt)
    Set wsLst = ObtenirOuCreerFeuille(FEUILLE_LISTES, wsPar)

    CreerTableTransactions wsTr
    CreerTableCategories wsCat
    CreerTableComptes wsCpt
    CreerTablesParametres wsPar
    CreerListes wsLst
    Application.Calculate   ' listes à jour avant de poser les validations
    AppliquerValidations
    ConstruireAccueil wsAcc

    On Error Resume Next
    Application.MacroOptions Macro:="OuvrirSaisie", _
        Description:="Ouvre le formulaire de saisie d'une opération", ShortcutKey:="N"
    On Error GoTo Erreur

    wsLst.Visible = xlSheetHidden
    termine = True

Sortie:
    AccelererFin
    If termine Then
        wsAcc.Activate
        Application.Calculate
        MsgBox "Installation terminée." & vbCrLf & vbCrLf & _
               "• Vérifie tes comptes dans la feuille « " & FEUILLE_COMPTES & " » (soldes initiaux)." & vbCrLf & _
               "• Ajuste les catégories dans « " & FEUILLE_CATEGORIES & " »." & vbCrLf & _
               "• Ctrl+Maj+N ouvre la saisie." & _
               IIf(ThisWorkbook.FileFormat <> xlOpenXMLWorkbookMacroEnabled, _
                   vbCrLf & vbCrLf & "Pense à enregistrer au format .xlsm, sinon les macros seront perdues.", ""), _
               vbInformation, APP_NOM
    End If
    Exit Sub

Erreur:
    GererErreur "modSetup.InstallerClasseur", Err.Number, Err.Description
    Resume Sortie
End Sub

' ---------------------------------------------------------------
' Tables
' ---------------------------------------------------------------
Private Sub CreerTableTransactions(ByVal ws As Worksheet)
    Dim lo As ListObject
    Set lo = CreerTable(ws, TBL_TRANSACTIONS, Array( _
        "ID", "Date", "Libellé", "Montant", "Type", "Catégorie", "Sous-catégorie", _
        "Compte", "Paiement", "Pointé", "Note", "Lien", "Mois", "Créé le"))

    FormaterColonne lo, "ID", "0", 7, xlCenter
    FormaterColonne lo, "Date", FORMAT_DATE, 11, xlCenter
    FormaterColonne lo, "Libellé", "@", 34
    FormaterColonne lo, "Montant", FORMAT_EUR, 14
    FormaterColonne lo, "Type", "@", 10
    FormaterColonne lo, "Catégorie", "@", 18
    FormaterColonne lo, "Sous-catégorie", "@", 22
    FormaterColonne lo, "Compte", "@", 18
    FormaterColonne lo, "Paiement", "@", 15
    FormaterColonne lo, "Pointé", "@", 8, xlCenter
    FormaterColonne lo, "Note", "@", 30
    FormaterColonne lo, "Lien", "0", 7, xlCenter
    FormaterColonne lo, "Mois", FORMAT_MOIS, 15
    FormaterColonne lo, "Créé le", FORMAT_HORODATAGE, 16

    FigerEntete ws
End Sub

Private Sub CreerTableCategories(ByVal ws As Worksheet)
    Dim lo As ListObject
    Set lo = CreerTable(ws, TBL_CATEGORIES, _
        Array("Type", "Catégorie", "Sous-catégorie", "Active"), CategoriesParDefaut())
    FormaterColonne lo, "Type", "@", 12
    FormaterColonne lo, "Catégorie", "@", 22
    FormaterColonne lo, "Sous-catégorie", "@", 26
    FormaterColonne lo, "Active", "@", 9, xlCenter
    FigerEntete ws
End Sub

Private Sub CreerTableComptes(ByVal ws As Worksheet)
    Dim lo As ListObject, ouverture As Date
    ouverture = DateSerial(Year(Date), 1, 1)
    Set lo = CreerTable(ws, TBL_COMPTES, _
        Array("Compte", "Type de compte", "Solde initial", "Ouverture", "Actif", "Solde actuel"), _
        Matrice(Array( _
            Array("Compte courant", "Courant", 0, ouverture, "Oui", ""), _
            Array("Livret A", "Épargne", 0, ouverture, "Oui", ""), _
            Array("Espèces", "Espèces", 0, ouverture, "Oui", ""))))

    FormaterColonne lo, "Compte", "@", 22
    FormaterColonne lo, "Type de compte", "@", 16
    FormaterColonne lo, "Solde initial", FORMAT_EUR, 15
    FormaterColonne lo, "Ouverture", FORMAT_DATE, 12, xlCenter
    FormaterColonne lo, "Actif", "@", 8, xlCenter
    FormaterColonne lo, "Solde actuel", FORMAT_EUR, 15

    ' Colonne calculée : solde initial + somme des opérations du compte
    If Not lo.ListColumns("Solde actuel").DataBodyRange Is Nothing Then
        lo.ListColumns("Solde actuel").DataBodyRange.Formula = _
            "=[@[Solde initial]]+SUMIFS(" & TBL_TRANSACTIONS & "[Montant]," & _
            TBL_TRANSACTIONS & "[Compte],[@Compte])"
    End If
End Sub

Private Sub CreerTablesParametres(ByVal ws As Worksheet)
    Dim lo As ListObject
    Set lo = CreerTable(ws, TBL_PARAMETRES, Array("Paramètre", "Valeur", "Description"), _
        Matrice(Array( _
            Array("Devise", "EUR", "Devise d'affichage des montants"), _
            Array("DernierID", 0, "Dernier identifiant attribué (géré automatiquement)"), _
            Array("DernierCompte", "", "Compte proposé par défaut dans la saisie"), _
            Array("Version", APP_VERSION, "Version de la structure du classeur"))))
    FormaterColonne lo, "Paramètre", "@", 18
    FormaterColonne lo, "Valeur", "General", 18
    FormaterColonne lo, "Description", "@", 48

    Set lo = CreerTable(ws, TBL_PAIEMENTS, Array("Moyen de paiement"), _
        Matrice(Array(Array("Carte bancaire"), Array("Virement"), Array("Prélèvement"), _
                      Array("Espèces"), Array("Chèque"), Array("Autre"))), "F1")
    FormaterColonne lo, "Moyen de paiement", "@", 22
End Sub

' Listes de validation sur une feuille masquée, exposées par des noms.
' Les noms évitent les formules dans les validations (fonctionne quelle que soit la langue d'Excel).
Private Sub CreerListes(ByVal ws As Worksheet)
    ws.Cells.Clear
    ws.Range("A1").Value = "Catégories actives"
    ws.Range("A2").Formula2 = "=SORT(UNIQUE(FILTER(" & TBL_CATEGORIES & "[Catégorie]," & _
                              TBL_CATEGORIES & "[Active]=""Oui"")))"
    ws.Range("B1:B4").Value = Application.WorksheetFunction.Transpose( _
        Array("Types", TYPE_DEPENSE, TYPE_REVENU, TYPE_VIREMENT))
    ws.Range("C1:C3").Value = Application.WorksheetFunction.Transpose(Array("Oui/Non", "Oui", "Non"))
    ws.Range("A1:C1").Font.Bold = True

    DefinirNom "lstCategories", "='" & ws.Name & "'!$A$2#"
    DefinirNom "lstTypes", "='" & ws.Name & "'!$B$2:$B$4"
    DefinirNom "lstOuiNon", "='" & ws.Name & "'!$C$2:$C$3"
    DefinirNom "lstComptes", "=" & TBL_COMPTES & "[Compte]"
    DefinirNom "lstPaiements", "=" & TBL_PAIEMENTS & "[Moyen de paiement]"
End Sub

Private Sub AppliquerValidations()
    Dim lo As ListObject

    Set lo = ObtenirTable(TBL_TRANSACTIONS)
    AppliquerListe lo, "Type", "lstTypes"
    AppliquerListe lo, "Catégorie", "lstCategories"
    AppliquerListe lo, "Compte", "lstComptes"
    AppliquerListe lo, "Paiement", "lstPaiements"
    AppliquerListe lo, "Pointé", "lstOuiNon"

    Set lo = ObtenirTable(TBL_CATEGORIES)
    AppliquerListe lo, "Type", "lstTypes"
    AppliquerListe lo, "Active", "lstOuiNon"

    Set lo = ObtenirTable(TBL_COMPTES)
    AppliquerListe lo, "Actif", "lstOuiNon"
End Sub

' ---------------------------------------------------------------
' Accueil
' ---------------------------------------------------------------
Private Sub ConstruireAccueil(ByVal ws As Worksheet)
    Dim debutMois As String
    debutMois = "DATE(YEAR(TODAY()),MONTH(TODAY()),1)"

    ws.Cells.Clear
    ws.Columns("A").ColumnWidth = 3
    ws.Columns("B").ColumnWidth = 24
    ws.Columns("C").ColumnWidth = 18
    ws.Columns("D").ColumnWidth = 4

    With ws.Range("B2")
        .Value = APP_NOM
        .Font.Size = 20
        .Font.Bold = True
        .Font.Color = RGB(31, 56, 100)
    End With
    With ws.Range("B3")
        .Value = "Saisis tes opérations, suis tes comptes."
        .Font.Italic = True
        .Font.Color = RGB(110, 110, 110)
    End With

    ws.Range("B5").Value = "Solde total des comptes"
    ws.Range("C5").Formula = "=SUM(" & TBL_COMPTES & "[Solde actuel])"
    ws.Range("B6").Value = "Revenus du mois"
    ws.Range("C6").Formula = "=SUMIFS(" & TBL_TRANSACTIONS & "[Montant]," & TBL_TRANSACTIONS & _
        "[Type],""" & TYPE_REVENU & """," & TBL_TRANSACTIONS & "[Mois]," & debutMois & ")"
    ws.Range("B7").Value = "Dépenses du mois"
    ws.Range("C7").Formula = "=-SUMIFS(" & TBL_TRANSACTIONS & "[Montant]," & TBL_TRANSACTIONS & _
        "[Type],""" & TYPE_DEPENSE & """," & TBL_TRANSACTIONS & "[Mois]," & debutMois & ")"
    ws.Range("B8").Value = "Solde du mois"
    ws.Range("C8").Formula = "=C6-C7"

    ws.Range("C5:C8").NumberFormat = FORMAT_EUR
    ws.Range("C5:C8").Font.Bold = True
    ws.Range("B8:C8").Borders(xlEdgeTop).Weight = xlThin
    ws.Range("B5:B8").Font.Color = RGB(64, 64, 64)

    AjouterBouton ws, "btnSaisie", "Nouvelle opération", "OuvrirSaisie", ws.Range("E5"), RGB(31, 120, 80)
    AjouterBouton ws, "btnTransactions", "Voir les transactions", "AllerTransactions", ws.Range("E8"), RGB(31, 56, 100)
    AjouterBouton ws, "btnCategories", "Catégories", "AllerCategories", ws.Range("E11"), RGB(90, 90, 90)
    AjouterBouton ws, "btnComptes", "Comptes", "AllerComptes", ws.Range("E14"), RGB(90, 90, 90)

    With ws.Range("B11")
        .Value = "Raccourci : Ctrl+Maj+N ouvre la saisie."
        .Font.Color = RGB(110, 110, 110)
    End With

    ws.Activate
    ActiveWindow.DisplayGridlines = False
    ActiveWindow.DisplayHeadings = False
End Sub

Private Sub AjouterBouton(ByVal ws As Worksheet, ByVal nom As String, ByVal texte As String, _
                          ByVal macro As String, ByVal cible As Range, ByVal couleur As Long)
    Dim s As Shape
    On Error Resume Next
    ws.Shapes(nom).Delete
    On Error GoTo 0

    Set s = ws.Shapes.AddShape(msoShapeRoundedRectangle, cible.Left, cible.Top, 200, 32)
    s.Name = nom
    s.Fill.ForeColor.RGB = couleur
    s.Line.Visible = msoFalse
    With s.TextFrame2
        .VerticalAnchor = msoAnchorMiddle
        .TextRange.Text = texte
        .TextRange.ParagraphFormat.Alignment = msoAlignCenter
        .TextRange.Font.Size = 11
        .TextRange.Font.Bold = msoTrue
        .TextRange.Font.Fill.ForeColor.RGB = RGB(255, 255, 255)
    End With
    s.Placement = xlMove
    s.OnAction = macro
End Sub

' ---------------------------------------------------------------
' Aides
' ---------------------------------------------------------------
Private Function ObtenirOuCreerFeuille(ByVal nom As String, ByVal apres As Worksheet) As Worksheet
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = ThisWorkbook.Worksheets(nom)
    On Error GoTo 0
    If Not ws Is Nothing Then
        Set ObtenirOuCreerFeuille = ws
        Exit Function
    End If

    If apres Is Nothing Then Set ws = FeuilleVideParDefaut()   ' recycle "Feuil1"
    If ws Is Nothing Then
        If apres Is Nothing Then
            Set ws = ThisWorkbook.Worksheets.Add(Before:=ThisWorkbook.Worksheets(1))
        Else
            Set ws = ThisWorkbook.Worksheets.Add(After:=apres)
        End If
    End If
    ws.Name = nom
    Set ObtenirOuCreerFeuille = ws
End Function

Private Function FeuilleVideParDefaut() As Worksheet
    Dim ws As Worksheet
    For Each ws In ThisWorkbook.Worksheets
        If ws.Name Like "Feuil#*" Or ws.Name Like "Sheet#*" Then
            If Application.WorksheetFunction.CountA(ws.Cells) = 0 _
               And ws.ListObjects.Count = 0 And ws.Shapes.Count = 0 Then
                Set FeuilleVideParDefaut = ws
                Exit Function
            End If
        End If
    Next ws
End Function

' Crée la table si absente (données conservées sinon). donnees : tableau 2D base 1.
Private Function CreerTable(ByVal ws As Worksheet, ByVal nom As String, ByVal entetes As Variant, _
                            Optional ByVal donnees As Variant, Optional ByVal ancre As String = "A1") As ListObject
    Dim lo As ListObject, cellule As Range, nbCol As Long, nbLig As Long

    Set lo = ObtenirTable(nom)
    If Not lo Is Nothing Then
        Set CreerTable = lo
        Exit Function
    End If

    nbCol = UBound(entetes) - LBound(entetes) + 1
    Set cellule = ws.Range(ancre)
    If Application.WorksheetFunction.CountA(cellule.Resize(2, nbCol)) > 0 Then
        Err.Raise vbObjectError + 700, "CreerTable", _
            "La zone " & cellule.Resize(1, nbCol).Address(False, False) & " de la feuille « " & ws.Name & _
            " » contient déjà des données. Vide-la ou renomme la feuille, puis relance l'installation."
    End If

    cellule.Resize(1, nbCol).Value = entetes
    If Not IsMissing(donnees) Then
        If IsArray(donnees) Then
            nbLig = UBound(donnees, 1) - LBound(donnees, 1) + 1
            cellule.Offset(1, 0).Resize(nbLig, nbCol).Value = donnees
        End If
    End If

    Set lo = ws.ListObjects.Add(xlSrcRange, cellule.Resize(1 + IIf(nbLig = 0, 1, nbLig), nbCol), , xlYes)
    lo.Name = nom
    lo.TableStyle = "TableStyleMedium2"
    If nbLig = 0 Then
        If lo.ListRows.Count > 0 Then lo.ListRows(1).Delete
    End If
    lo.HeaderRowRange.Font.Bold = True
    Set CreerTable = lo
End Function

' Format, largeur et alignement appliqués à la colonne entière (lignes futures comprises).
Private Sub FormaterColonne(ByVal lo As ListObject, ByVal entete As String, ByVal formatNombre As String, _
                            ByVal largeur As Double, Optional ByVal alignement As Long = 0)
    Dim col As Range
    Set col = lo.ListColumns(IndexColonne(lo, entete)).Range.EntireColumn
    col.NumberFormat = formatNombre
    col.ColumnWidth = largeur
    If alignement <> 0 Then col.HorizontalAlignment = alignement
End Sub

Private Sub AppliquerListe(ByVal lo As ListObject, ByVal entete As String, ByVal nomListe As String)
    Dim ws As Worksheet, c As Long, zone As Range
    Set ws = lo.Parent
    c = lo.ListColumns(IndexColonne(lo, entete)).Range.Column
    Set zone = ws.Range(ws.Cells(lo.HeaderRowRange.Row + 1, c), ws.Cells(ws.Rows.Count, c))
    With zone.Validation
        .Delete
        .Add Type:=xlValidateList, AlertStyle:=xlValidAlertStop, Operator:=xlBetween, _
             Formula1:="=" & nomListe
        .IgnoreBlank = True
        .InCellDropdown = True
        .ErrorTitle = APP_NOM
        .ErrorMessage = "Choisis une valeur de la liste."
    End With
End Sub

Private Sub DefinirNom(ByVal nom As String, ByVal refersTo As String)
    On Error Resume Next
    ThisWorkbook.Names(nom).Delete
    On Error GoTo 0
    ThisWorkbook.Names.Add Name:=nom, RefersTo:=refersTo
End Sub

Private Sub FigerEntete(ByVal ws As Worksheet)
    ws.Activate
    With ActiveWindow
        .FreezePanes = False
        .ScrollRow = 1
        .ScrollColumn = 1
        .SplitColumn = 0
        .SplitRow = 1
        .FreezePanes = True
    End With
End Sub

' Convertit un tableau de lignes (Array(Array(...), ...)) en tableau 2D base 1.
Private Function Matrice(ByVal lignes As Variant) As Variant
    Dim i As Long, j As Long, nl As Long, nc As Long, m() As Variant, ligne As Variant
    nl = UBound(lignes) - LBound(lignes) + 1
    nc = UBound(lignes(LBound(lignes))) - LBound(lignes(LBound(lignes))) + 1
    ReDim m(1 To nl, 1 To nc)
    For i = 1 To nl
        ligne = lignes(LBound(lignes) + i - 1)
        For j = 1 To nc
            m(i, j) = ligne(LBound(ligne) + j - 1)
        Next j
    Next i
    Matrice = m
End Function

' Format : "Type|Catégorie|Sous-cat 1;Sous-cat 2;..."
Private Function CategoriesParDefaut() As Variant
    Dim spec As Variant, parties() As String, sous() As String
    Dim i As Long, j As Long, n As Long, m() As Variant

    spec = Array( _
        "Dépense|Logement|Loyer;Électricité;Gaz;Eau;Internet et téléphone;Assurance habitation;Entretien", _
        "Dépense|Alimentation|Courses;Restaurant;Livraison", _
        "Dépense|Transport|Carburant;Transports en commun;Entretien véhicule;Assurance auto;Péage et parking", _
        "Dépense|Santé|Médecin;Pharmacie;Mutuelle;Optique et dentaire", _
        "Dépense|Loisirs|Sorties;Abonnements;Sport;Voyages;Culture", _
        "Dépense|Shopping|Vêtements;Équipement maison;High-tech", _
        "Dépense|Éducation|Formation;Livres;Fournitures", _
        "Dépense|Famille|Enfants;Cadeaux;Dons", _
        "Dépense|Impôts et taxes|Impôt sur le revenu;Taxe foncière;Autres taxes", _
        "Dépense|Banque|Frais bancaires;Intérêts d'emprunt", _
        "Dépense|Divers|Imprévus;Autres", _
        "Revenu|Salaire|Salaire;Prime;Heures supplémentaires", _
        "Revenu|Revenus annexes|Freelance;Vente d'objets;Location", _
        "Revenu|Aides|Allocations;Remboursements", _
        "Revenu|Placements|Intérêts;Dividendes;Plus-values", _
        "Revenu|Divers|Cadeaux reçus;Autres", _
        "Virement|Virement interne|Épargne;Entre comptes;Retrait espèces")

    For i = LBound(spec) To UBound(spec)
        n = n + UBound(Split(Split(spec(i), "|")(2), ";")) + 1
    Next i
    ReDim m(1 To n, 1 To 4)

    n = 0
    For i = LBound(spec) To UBound(spec)
        parties = Split(spec(i), "|")
        sous = Split(parties(2), ";")
        For j = 0 To UBound(sous)
            n = n + 1
            m(n, 1) = parties(0)
            m(n, 2) = parties(1)
            m(n, 3) = sous(j)
            m(n, 4) = "Oui"
        Next j
    Next i
    CategoriesParDefaut = m
End Function
