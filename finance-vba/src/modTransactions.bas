Attribute VB_Name = "modTransactions"
Option Explicit

' Écriture des opérations dans tblTransactions.
' Colonnes : ID | Date | Libellé | Montant | Type | Catégorie | Sous-catégorie |
'            Compte | Paiement | Pointé | Note | Lien | Mois | Créé le

' Enregistre l'opération. Retourne le ou les ID créés ("12" ou "12, 13" pour un virement).
Public Function EnregistrerTransaction(ByVal t As clsTransaction) As String
    Dim lo As ListObject, erreurs As String
    Dim id1 As Long, id2 As Long, base As String, paiement As String
    Dim numero As Long, description As String

    erreurs = t.Valider()
    If Len(erreurs) > 0 Then Err.Raise vbObjectError + 600, "EnregistrerTransaction", erreurs

    Set lo = ObtenirTable(TBL_TRANSACTIONS)
    If lo Is Nothing Then
        Err.Raise vbObjectError + 601, "EnregistrerTransaction", _
            "Table " & TBL_TRANSACTIONS & " absente. Lance InstallerClasseur."
    End If

    AccelererDebut
    On Error GoTo Erreur

    If t.TypeOperation = TYPE_VIREMENT Then
        base = Trim$(t.Libelle)
        If Len(base) = 0 Then base = "Virement interne"
        paiement = t.Paiement
        If Len(paiement) = 0 Then paiement = "Virement"
        id1 = ProchainID()
        id2 = ProchainID()
        AjouterLigne lo, id1, t, t.Compte, -t.Montant, base & " vers " & t.CompteDestination, paiement, id2
        AjouterLigne lo, id2, t, t.CompteDestination, t.Montant, base & " depuis " & t.Compte, paiement, id1
        EnregistrerTransaction = id1 & ", " & id2
    Else
        id1 = ProchainID()
        AjouterLigne lo, id1, t, t.Compte, _
            IIf(t.TypeOperation = TYPE_DEPENSE, -t.Montant, t.Montant), _
            Trim$(t.Libelle), t.Paiement, 0
        EnregistrerTransaction = CStr(id1)
    End If

    EcrireParam "DernierCompte", t.Compte
    AccelererFin
    Exit Function

Erreur:
    numero = Err.Number
    description = Err.Description
    AccelererFin
    Err.Raise numero, "EnregistrerTransaction", description
End Function

Private Sub AjouterLigne(ByVal lo As ListObject, ByVal id As Long, ByVal t As clsTransaction, _
                         ByVal compte As String, ByVal montant As Double, ByVal libelle As String, _
                         ByVal paiement As String, ByVal lien As Long)
    Dim lr As ListRow
    Set lr = lo.ListRows.Add(AlwaysInsert:=True)

    Ecrire lo, lr, "ID", id
    Ecrire lo, lr, "Date", t.DateOperation
    Ecrire lo, lr, "Libellé", libelle
    Ecrire lo, lr, "Montant", montant
    Ecrire lo, lr, "Type", t.TypeOperation
    Ecrire lo, lr, "Catégorie", t.Categorie
    Ecrire lo, lr, "Sous-catégorie", t.SousCategorie
    Ecrire lo, lr, "Compte", compte
    Ecrire lo, lr, "Paiement", paiement
    Ecrire lo, lr, "Pointé", "Non"
    Ecrire lo, lr, "Note", t.Note
    If lien > 0 Then Ecrire lo, lr, "Lien", lien
    Ecrire lo, lr, "Mois", DateSerial(Year(t.DateOperation), Month(t.DateOperation), 1)
    Ecrire lo, lr, "Créé le", Now
End Sub

Private Sub Ecrire(ByVal lo As ListObject, ByVal lr As ListRow, ByVal entete As String, ByVal valeur As Variant)
    lr.Range.Cells(1, IndexColonne(lo, entete)).Value = valeur
End Sub
